# Aplikasi Petugas — Flutter (Android)

Aplikasi Android **khusus Petugas** (K-05) untuk mencatat jimpitan mingguan, absensi, dan
penyerahan uang. Dirancang **offline-first** (K-45): semua layar membaca SQLite lokal yang
terenkripsi, jaringan hanya dipakai untuk sinkronisasi. **Tanpa GPS/lokasi sama sekali** (K-33).

| Fitur | Lokasi kode |
|-------|-------------|
| AP-01 Login, ganti password, sesi | `lib/features/auth` |
| AP-02 Beranda (jadwal, absensi, progres, indikator sinkron) | `lib/features/dashboard` |
| AP-03 Absensi masuk/pulang (online → fallback offline) | `lib/features/absensi` |
| AP-04 Scan QR `JRT1:<token>` | `lib/features/scan_qr` |
| AP-05 Form pencatatan (scan & manual) | `lib/features/pencatatan` |
| AP-06 Daftar rumah (cari, filter zona, penanda) | `lib/features/rumah` |
| AP-07 Riwayat pencatatan + status sinkron | `lib/features/riwayat` |
| AP-08 Rekap & serahkan tugas | `lib/features/rekap_tugas` |
| AP-09 Sinkronisasi (outbox, push, pull, push segera) | `lib/core/sync`, `lib/features/sinkronisasi` |
| Rekap Saya: kehadiran & tunggakan denda (K-37, K-39) | `lib/features/rekap_saya` |
| Regu Saya: total regu, anggota, rumah sudah/belum ditarik & pencatatnya (K-34–K-36) | `lib/features/regu` |

## Struktur

```
lib/
├── main.dart                 # buka DB terenkripsi, daftarkan WorkManager, ProviderScope
├── app/aplikasi.dart         # MaterialApp (id_ID, tema gelap kontras tinggi) + gerbang sesi
├── core/
│   ├── config/               # Konfigurasi (API_BASE_URL, selang sinkron, cek HTTPS rilis)
│   ├── network/              # JimpitanApi (kontrak) + DioJimpitanApi, pemetaan galat API
│   ├── database/             # Tabel drift, pembuka SQLCipher, helper stream
│   ├── sync/                 # MesinSinkron, outbox, penerap pull, pemroses hasil push, offset waktu
│   ├── security/             # Secure storage, device_id, token, kunci database
│   ├── ui/                   # Tema & komponen umum
│   ├── utils/                # Format rupiah/tanggal WIB, jam, UUID
│   └── providers.dart        # Provider Riverpod inti
└── features/<fitur>/{data,domain,presentation}
```

Paket utama (dikunci di `pubspec.lock`, semua dirilis ≥ 2 minggu sebelum pengembangan):
flutter_riverpod 3.4.3, dio 5.11.1, drift 2.35.3 (+ drift_dev 2.35.2, build_runner 2.17.1),
sqlite3 3.8.0 (SQLCipher lewat build hooks), flutter_secure_storage 11.2.0, mobile_scanner 7.4.2,
connectivity_plus 7.3.2, workmanager 0.10.10, device_info_plus 13.3.0, package_info_plus 10.2.2,
uuid 4.6.0, intl 0.20.3.

## Menyiapkan & menjalankan

Prasyarat: Flutter 3.47+ (Dart 3.13+). Untuk build/run di HP: Android SDK + JDK 17.

```bash
cd apps/mobile
flutter pub get
# Kode drift (*.g.dart) sudah ikut di repo; jalankan ulang bila tabel diubah:
dart run build_runner build --delete-conflicting-outputs

flutter analyze
flutter test
```

Menjalankan di emulator (backend lokal di port 8000):

```bash
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:8000/api/v1
```

Di HP fisik gunakan IP komputer di jaringan yang sama, mis. `http://192.168.1.10:8000/api/v1`
(hanya build **debug** yang boleh HTTP).

### Konfigurasi base URL

`API_BASE_URL` diatur saat build dengan `--dart-define` (default `http://10.0.2.2:8000/api/v1`).
Build **rilis wajib HTTPS**: aplikasi menolak berjalan bila URL bukan `https://`, dan
`android:usesCleartextTraffic="false"` di manifest utama (manifest debug mengizinkan HTTP).

## Build APK rilis (mesin dengan Android SDK)

1. Buat keystore **di luar repo** (sekali saja, simpan cadangannya di tempat aman):
   ```bash
   keytool -genkey -v -keystore ~/rahasia/jimpitan-petugas.jks \
     -keyalg RSA -keysize 2048 -validity 10000 -alias jimpitan
   ```
2. Salin `android/key.properties.contoh` menjadi `android/key.properties` dan isi path/password.
   File ini dan `*.jks`/`*.keystore` sudah diabaikan git — **jangan pernah di-commit**.
3. Build:
   ```bash
   flutter build apk --release --dart-define=API_BASE_URL=https://domain-rt.example/api/v1
   # hasil: build/app/outputs/flutter-apk/app-release.apk
   ```
   Tanpa `key.properties`, Gradle memberi peringatan dan memakai kunci debug — APK seperti itu
   jangan dibagikan ke petugas.
4. Naikkan `version:` di `pubspec.yaml` setiap rilis. Server menolak login dari versi di bawah
   pengaturan `mobile.versi_minimum` (HTTP 426 `VERSI_APLIKASI_USANG`).

Konfigurasi Android: `minSdk 26`, `applicationId id.jimpitanrt.petugas`, `allowBackup=false`
+ aturan ekstraksi data (tanpa backup cloud), izin yang dideklarasikan aplikasi hanya `INTERNET`
dan `CAMERA`. Izin lokasi, `POST_NOTIFICATIONS`, dan `FOREGROUND_SERVICE_SHORT_SERVICE` dihapus
eksplisit (`tools:node="remove"`). Plugin tetap menggabungkan izin teknis non-sensitif
(`ACCESS_NETWORK_STATE` dari connectivity_plus; `WAKE_LOCK`, `RECEIVE_BOOT_COMPLETED`,
`FOREGROUND_SERVICE` dari WorkManager) — periksa `aapt dump permissions` setelah build.

## Fitur regu (K-34, K-35, K-36, A-108–A-110)

Regu = semua petugas pada **periode + tanggal + zona** yang sama; tiap petugas tetap login dengan
akunnya sendiri.

- **Layar "Regu Saya"** (`features/regu/presentation/screens/regu_screen.dart`) — dibuka dari tombol
  "Regu Saya" di kartu jadwal beranda dan dari layar rekap tugas. Isi: nama regu, tanggal, status
  (`berlangsung` / `siap_disetor` / `sudah_disetor` / `tanpa_anggota`), kartu besar **total uang
  regu** + uang saya, progres rumah sudah/belum ditarik, daftar anggota (jumlah rumah, total, absen,
  serah), daftar rumah dengan filter **Semua / Belum ditarik / Sudah ditarik** (+ cari, termasuk
  nama pencatat), tiap baris menampilkan "Ditarik oleh …" & nominal, konflik ditandai merah.
- **"Realtime" = polling** (A-108): `GET /mobile/tugas/{id}/regu` tiap 15 detik
  (`Konfigurasi.selangPollingRegu`) **hanya selama layar terbuka dan aplikasi di depan**
  (`PengendaliPolling` + `AppLifecycleListener`; berhenti saat latar/ditutup, tidak bertumpuk).
  Tombol segarkan / tarik-untuk-segarkan, label "Diperbarui HH:mm:ss".
- **Offline**: respons terakhir per tugas disimpan di tabel `regu_cache` (database SQLCipher). Bila
  galat jaringan/5xx, layar memakai cache dengan penanda "Offline — data regu terakhir pukul …".
  404 (tugas bukan milik sendiri) tidak memakai cache.
- **Total sendiri selalu akurat**: data server/cache digabung dengan pencatatan lokal milik sendiri
  (`RingkasanRegu.gabungLokal`): pencatatan lokal (termasuk yang belum terkirim/hasil edit)
  menggantikan versi server; total regu = total server − total saya di server + total saya di HP.
  Rumah yang ditarik anggota lain tetapi juga dicatat sendiri ditandai konflik.
- **Rekap & serahkan** (`DetailRekapScreen`): kartu **Uang saya** angka besar (dari HP, bisa offline),
  jumlah rumah & per status, lalu bagian **Total Regu** (online/cache) dengan rincian per anggota
  — layar ini yang ditunjukkan ke bendahara. Isian "Uang diserahkan" otomatis = total sendiri
  (mengikuti total terbaru sampai petugas mengubahnya; catatan wajib bila berbeda).
- **Push segera** (`core/sync/pemicu_push_segera.dart`): setelah pencatatan disimpan/diubah, sinkron
  dipicu dengan debounce 1,5 detik; bila sinkron lain sedang berjalan, ditunggu lalu dijalankan satu
  putaran baru (tidak dobel). Offline → data tetap di outbox.
- **Daftar rumah & form**: pull kini membawa `petugas_kode`/`petugas_nama` untuk pencatatan petugas
  lain (tanpa nominal) → daftar rumah menampilkan "Ditarik oleh <nama>", dan konfirmasi sebelum
  mencatat rumah tersebut menyebut nama pencatatnya.

## Rekap Saya — absensi & denda (K-37–K-39, A-111–A-113)

- Layar **Rekap Saya** (menu ⋮ di halaman utama dan tombol di beranda) dari
  `GET /mobile/rekap-saya` (rentang default server: 3 bulan lalu s.d. 2 minggu ke depan): kartu
  **tunggakan denda** (merah bila > 0; total lunas & jumlah dibebaskan), kartu **kehadiran**
  (hadir / tidak hadir / % hadir, akan datang, dibatalkan), dan riwayat per jadwal (status, regu,
  jam masuk/pulang, absen offline, denda + status lunas/dibebaskan beserta alasan).
- **Cache offline**: respons terakhir + waktu ambil disimpan di `meta_sync` (kunci `rekap_saya`,
  database terenkripsi, ikut dibersihkan saat ganti akun). Offline → "Offline — data terakhir …".
- **Beranda**: peringatan merah "Tunggakan denda Rp X" (dari cache terakhir) yang menaut ke Rekap
  Saya. Cache diperbarui saat layar dibuka dan otomatis setelah sinkron berhasil (paling sering tiap
  10 menit, `Konfigurasi.selangRekapSaya`; sinkron manual selalu memperbarui).
- Denda Rp10.000 (diatur Admin) bila tidak absen masuk sama sekali; terbit H+2; dapat dibebaskan
  Admin. Aplikasi hanya menampilkan — perhitungan & status sepenuhnya dari server.

## Skema database lokal

`AppDatabase.schemaVersion = 3`. Migrasi **hanya menambah** kolom/tabel (outbox tidak pernah dihapus):

| Versi | Perubahan |
|-------|-----------|
| 1 | Tabel awal: `meta_sync`, `zona_lokal`, `rumah_lokal`, `qr_lokal`, `periode_lokal`, `jadwal_lokal`, `tugas_lokal`, `absensi_lokal`, `pencatatan_lokal`, `outbox` |
| 2 | `tugas_lokal.keputusan_verifikasi`, `tugas_lokal.catatan_verifikasi` |
| 3 | `pencatatan_lokal.petugas_kode`, `pencatatan_lokal.petugas_nama` (pencatat milik petugas lain); tabel `regu_cache(tugas_id PK, isi JSON, diambil_at)` |

Diuji di `test/regu_test.dart` (DB v2 dengan outbox → dibuka v3: kolom/tabel baru ada, outbox utuh).

## Arsitektur sinkronisasi (docs/05 §6)

```
UI ──baca/tulis──▶ SQLite (SQLCipher) ──▶ outbox ──push──▶ /mobile/sync/push
                        ▲                                   │ hasil per item
                        └──── upsert + tombstone ◀── pull ──┘ /mobile/sync/pull?cursor=
```

- **Tulis lokal dulu.** Pencatatan dan absensi offline punya ID UUID yang dibuat HP. Setiap edit
  pencatatan menaikkan `versi`; outbox menyimpan **satu item per entitas** (payload diganti oleh
  edit berikutnya) sehingga `items.*.id` dalam batch selalu unik.
- **Urutan: push dulu, lalu pull** (`MesinSinkron`). Push dalam batch ≤ 200 item.
  | hasil | tindakan |
  |-------|----------|
  | `diterima` / `duplikat` | hapus dari outbox, perbarui data lokal dari `data` |
  | `konflik` | hapus dari outbox, tandai konflik + pesan |
  | `ditolak` | hapus dari outbox, tandai ditolak + pesan (tidak dikirim ulang) |
  | `tunda`, tanpa hasil, galat jaringan | tetap di outbox, `percobaan+1`, backoff 30 dtk × 2ⁿ (maks 30 mnt) |

  Item outbox dihapus hanya bila versinya sama dengan yang dikirim, jadi edit selama push
  berlangsung tidak hilang. Edit yang ditolak atas pencatatan yang sudah ada di server
  mengosongkan cursor agar pull berikutnya berupa snapshot penuh yang memulihkan data server.
- **Pull** memakai cursor tersimpan (`meta_sync`), selalu *upsert* (cursor punya jeda aman 60 dtk),
  menerapkan tombstone (`dihapus: true` → rumah/zona dihapus; QR ditandai tidak aktif agar stiker
  lama dikenali sebagai "sudah dicabut"). Snapshot penuh membuang baris yang tidak lagi dikirim
  server, kecuali data lokal tertunda/ditolak. Edit lokal yang belum terkirim (versi lebih tinggi)
  dan absen pulang yang masih tertunda tidak ditimpa.
- **Offset waktu server** = `epoch_ms` server − titik tengah (waktu kirim, waktu terima) HP.
  Absensi offline mengirim `waktu_perangkat` (ISO +07:00) dan `offset_server_ms`; server memberi
  status `perlu_tinjauan` (A-41).
- **Absensi**: online lebih dulu (`POST /absensi/masuk|pulang` dengan `id` lokal); bila galat
  jaringan atau 5xx (termasuk 503 `JAM_SERVER_BELUM_SINKRON`) → outbox "tertunda". Absen masuk
  wajib sebelum mencatat (A-43).
- **Pemicu**: push segera (debounce 1,5 dtk) setelah pencatatan disimpan/diubah, saat halaman utama dibuka, aplikasi kembali ke depan, jaringan tersedia lagi
  (connectivity_plus), tiap 5 menit selama terbuka, tombol "Sinkron sekarang" (mengabaikan
  backoff), dan WorkManager periodik 15 menit di latar belakang (`core/sync/sinkron_latar.dart`).
- **Sesi**: 401 di tengah jalan → token dihapus, kembali ke login, **outbox tetap**. Login akun
  lain ditolak selama outbox milik akun lama belum kosong; bila kosong, data lokal akun lama
  dibersihkan. 403 `WAJIB_GANTI_PASSWORD` → layar ganti password.

## Pengujian

```bash
flutter test                        # unit + widget (DB in-memory, API palsu)
API_BASE_URL_INTEGRASI=http://127.0.0.1:8100/api/v1 flutter test -j 1 test/integrasi
```

- `test/aturan_pencatatan_test.dart` membandingkan aturan status/catatan dengan **output kode PHP
  backend** (`test/fixtures/paritas_aturan_pencatatan.json`, dibuat ulang dengan
  `php tool/buat_fixture_aturan.php > test/fixtures/paritas_aturan_pencatatan.json`).
- `test/database_terenkripsi_test.dart` memastikan file database benar-benar terenkripsi SQLCipher.
- Uji integrasi (opsional, dilewati bila env tidak di-set) menjalankan login → pull → absen masuk →
  pencatatan + push (+ edit & kirim ulang = duplikat) → rekap server = rekap lokal. Uji ini
  **mengubah data** server (pakai database dev dengan `DataContohSeeder`; default akun `petugas2`).
- `test/integrasi/regu_backend_test.dart`: dua HP (petugas1 & petugas2) dalam satu regu mencatat →
  `/tugas/{id}/regu` menunjukkan total & pencatat yang benar, pull membawa nama pencatat, tugas orang
  lain 404, cache dipakai saat server tak terjangkau. Prasyarat: jadwal hari ini kedua petugas diberi
  `zona_id` yang sama (`PUT /admin/jadwal/{id}`). Jalankan serial (`-j 1`): login dibatasi
  rate limit server.
- `test/rekap_saya_test.dart`: parsing respons rekap-saya, label status, cache offline, tampilan
  kosong/offline/online, peringatan denda beranda. Uji integrasi regu juga memeriksa `/rekap-saya`.
- `test/regu_test.dart` & `test/regu_screen_test.dart`: parsing respons regu, penggabungan total
  lokal+server, cache offline, migrasi v2→v3, debounce push segera, polling (berhenti di latar &
  saat layar ditutup), filter rumah.

## Sisa pekerjaan & keterbatasan (jujur)

1. **Belum pernah di-build/dijalankan di Android.** Lingkungan pengembangan tidak punya Android
   SDK, jadi `flutter build apk`, manifest merger, dan plugin native (kamera, secure storage,
   WorkManager, SQLCipher Android) belum terverifikasi di perangkat. Yang terverifikasi: `flutter
   analyze` bersih, unit/widget test, dan uji integrasi Dart terhadap backend asli.
2. **SQLCipher** dipilih lewat `hooks.user_defines.sqlite3.source: sqlcipher` (package:sqlite3 3.x).
   Terbukti bekerja di host (tes enkripsi lulus); di Android perlu dicek ukuran APK dan bahwa
   library SQLCipher (beserta OpenSSL) ikut terbundel. Bila ada data dari build lama yang belum
   terenkripsi, belum ada migrasi plaintext → terenkripsi (saat ini tidak relevan karena rilis
   pertama).
3. **WorkManager** (sinkron latar belakang) belum diuji di perangkat; isolate latar membuka DB
   sendiri (WAL + busy_timeout). Bila bermasalah, cukup hapus pemanggilan
   `PenjadwalSinkronWorkmanager().mulai()` di `main.dart` — sinkron latar depan tetap jalan.
4. Layar regu belum diuji di perangkat nyata dengan banyak rumah (daftar memakai `ListView.builder`;
   respons regu dikirim utuh tiap 15 detik — untuk ±100 rumah ukurannya puluhan KB).
5. Bila jam HP meleset > 24 jam dari server, `offset_server_ms` melebihi batas validasi server
   (`between:-86400000,86400000`) dan absensi offline akan `ditolak`.
6. Belum ada kunci aplikasi PIN/biometrik (opsional di AP-01), ikon/nama aplikasi masih bawaan
   Flutter, dan belum ada pemeriksaan `/mobile/versi` sebelum login (versi dicek saat login).
7. Layar regu memakai polling (bukan WebSocket, A-108): perubahan anggota lain terlihat paling lambat
   ±15 detik + jeda push HP mereka. Data anggota lain hanya sebaru sinkron terakhir mereka; bila HP
   anggota offline, pencatatannya baru tampil setelah HP itu online.
8. Penolakan batch-level (mis. 422 karena format item rusak) membuat seluruh batch diulang dengan
   backoff; payload dibuat aplikasi sendiri sehingga kasus ini seharusnya tidak terjadi.
