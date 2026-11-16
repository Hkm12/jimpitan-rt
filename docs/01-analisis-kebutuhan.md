# 01 — Analisis Kebutuhan

> Keputusan dan asumsi dirujuk dengan kode `K-xx` / `A-xx` dari
> [00-keputusan-dan-asumsi.md](00-keputusan-dan-asumsi.md).

## 1. Latar belakang

Jimpitan adalah iuran sukarela warga yang dikumpulkan secara rutin oleh petugas (biasanya petugas ronda).
Saat ini pencatatan umumnya manual di buku, sehingga muncul beberapa masalah:

- Sulit memastikan petugas benar-benar mendatangi setiap rumah.
- Rekap mingguan memakan waktu dan rawan salah hitung.
- Tidak ada jejak yang jelas antara uang yang dikumpulkan petugas, uang yang diterima bendahara, dan saldo kas.
- Koreksi data tidak terlacak.

Jimpitan RT mendigitalkan alur tersebut, mulai dari jadwal petugas, kunjungan rumah dengan scan QR, pencatatan nominal, verifikasi Admin, hingga buku kas dan laporan.

## 2. Aktor

| Aktor | Kanal | Deskripsi |
|-------|-------|-----------|
| **Super Admin** | Web Admin | Pengurus RT (ketua, bendahara, sekretaris). Mengelola semua data master, jadwal, verifikasi, kas, dan laporan. Semua Super Admin memiliki hak yang sama (K-03). |
| **Petugas** | Android | Warga yang ditugaskan mengambil jimpitan. Hanya dapat melihat dan mengelola tugasnya sendiri (K-06). |
| **Sistem (scheduler)** | Backend | Membuat periode mingguan otomatis (A-11), membersihkan token kedaluwarsa, dan menjalankan backup. |

## 3. Matriks hak akses

| Fitur | Super Admin (Web) | Petugas (Android) |
|-------|:-----------------:|:-----------------:|
| Login | ✅ (web saja, K-04) | ✅ (Android saja, K-05) |
| Dashboard | ✅ ringkasan RT | ✅ ringkasan tugas sendiri |
| Kelola rumah dan zona | ✅ CRUD | 👁 baca (daftar rumah) |
| Kelola akun petugas | ✅ CRUD, reset password, cabut perangkat | ✏️ ganti password sendiri |
| Kelola akun Super Admin | ✅ | ❌ |
| Jadwal petugas | ✅ CRUD | 👁 jadwal sendiri |
| Absensi | 👁 semua, konfirmasi `perlu_tinjauan` | ✏️ masuk/pulang sendiri |
| QR rumah | ✅ buat, cabut, cetak | 👁 scan |
| Periode jimpitan | ✅ buka/tutup | 👁 periode berjalan |
| Pencatatan jimpitan | 👁 semua, batalkan/koreksi, selesaikan konflik | ✏️ buat/ubah milik sendiri selama tugas belum diserahkan |
| Rekap dan penyerahan tugas | 👁 | ✏️ serahkan tugas sendiri |
| Verifikasi tugas | ✅ setujui/tolak | ❌ |
| Kas masuk/keluar | ✅ buat draft, verifikasi, balik | ❌ |
| Laporan | ✅ | ❌ (hanya rekap tugas sendiri) |
| Pengaturan | ✅ | ❌ |
| Audit log | 👁 | ❌ |

## 4. Kebutuhan fungsional — Web Admin

### WA-01 Autentikasi
- Login dengan username/email + password. Hanya peran `super_admin` yang diizinkan.
- Logout, ganti password, dan sesi kedaluwarsa otomatis saat tidak aktif.
- Pembatasan percobaan login (lihat dokumen keamanan).

### WA-02 Dashboard
- Saldo kas saat ini, kas masuk dan keluar bulan berjalan.
- Progres periode berjalan: jumlah rumah tercatat / total rumah aktif, total terkumpul, dan sebaran status.
- Tugas yang menunggu verifikasi, absensi `perlu_tinjauan`, dan pencatatan `konflik`.
- Grafik tren jimpitan beberapa minggu terakhir.

### WA-03 Manajemen rumah
- CRUD rumah: kode rumah, alamat, nomor, zona, nama kepala keluarga, nomor HP (opsional), **nominal default** (K-11), dan status hunian (`dihuni`/`kosong`/`tidak_aktif`).
- Riwayat perubahan nominal default.
- CRUD zona (blok/gang).
- Impor rumah dari CSV (memudahkan input awal).

### WA-04 Manajemen petugas
- CRUD akun petugas, aktif/nonaktif, dan reset password (A-60).
- Melihat dan mencabut perangkat yang terdaftar (A-61, A-63).

### WA-05 Manajemen Super Admin
- Tambah, nonaktifkan, dan reset password akun Super Admin.
- Admin tidak dapat menonaktifkan akunnya sendiri, dan minimal harus ada satu Super Admin aktif.

### WA-06 Jadwal petugas
- Membuat jadwal per tanggal dalam periode: petugas, jam, dan zona (opsional).
- Tampilan kalender/mingguan, serta salin jadwal dari minggu sebelumnya.

### WA-07 Absensi petugas
- Daftar absensi per periode/petugas: waktu masuk/pulang (waktu server), lokasi, dan sumber (online/offline).
- Konfirmasi atau koreksi absensi `perlu_tinjauan` (A-41), dengan alasan dan audit log.
- Rekap kehadiran: hadir, tidak hadir, dan terlambat.

### WA-08 QR rumah
- Membuat token QR per rumah (K-31, A-50), mencabut dan membuat ulang (A-51).
- Mencetak QR massal (PDF berisi label: kode rumah, alamat, QR).
- Riwayat QR per rumah.

### WA-09 Jimpitan mingguan
- Daftar periode, buka/tutup periode (A-12).
- Tabel pencatatan per periode: rumah, petugas, tagihan, diterima, status, metode (QR/manual), dan catatan.
- Membatalkan pencatatan dengan alasan, serta menyelesaikan pencatatan `konflik` (pilih yang berlaku).
- Daftar rumah yang belum didatangi pada periode berjalan.

### WA-10 Verifikasi hasil tugas
- Daftar tugas berstatus `diserahkan`.
- Detail tugas: daftar pencatatan, total tercatat, dan uang yang diklaim diserahkan petugas.
- **Setujui**: isi uang yang diterima Admin, sehingga kas masuk otomatis dibuat (A-32, A-33).
- **Tolak**: isi alasan, lalu tugas kembali ke petugas (A-31).

### WA-11 Kas masuk dan keluar
- Buku kas: daftar transaksi, filter tanggal/jenis/kategori, dan saldo berjalan.
- Membuat transaksi manual (draft), mengubah draft, membatalkan draft, dan memverifikasi (A-34, A-35).
- Membalik transaksi terverifikasi dengan alasan wajib (K-20, A-30).
- CRUD kategori kas. Kategori sistem *Jimpitan* tidak dapat dihapus.
- Unggah bukti untuk kas keluar (A-37).

### WA-12 Laporan
- Rekap jimpitan per periode dan per bulan.
- Riwayat dan tunggakan per rumah (A-25).
- Kinerja petugas: kehadiran, jumlah rumah didatangi, dan total terkumpul.
- Buku kas: saldo awal, masuk, keluar, dan saldo akhir per rentang tanggal.
- Ekspor (format menunggu T-04; usulan awal: PDF dan Excel/CSV).

### WA-13 Pengaturan dan audit log
- Pengaturan: identitas RT (nama, alamat, logo), hari mulai periode, nominal default untuk rumah baru, radius geofence opsional, dan batas waktu sesi.
- Audit log: siapa, kapan, aksi, entitas, data sebelum/sesudah, dan IP. Bisa difilter, tetapi tidak dapat diubah.

## 5. Kebutuhan fungsional — Android Petugas

### AP-01 Login
- Login dengan username + password. Hanya peran `petugas` yang diizinkan (K-05).
- Ganti password wajib pada login pertama (A-60).
- Tetap masuk selama token berlaku (A-61). Kunci aplikasi dengan PIN/biometrik bersifat opsional.

### AP-02 Dashboard
- Jadwal hari ini, status absensi, dan progres tugas (jumlah rumah tercatat, total uang).
- Indikator sinkronisasi: jumlah data belum terkirim dan waktu sinkron terakhir.

### AP-03 Absensi masuk dan pulang
- Tombol absen masuk/pulang dengan waktu dari server (K-30).
- Fallback offline sesuai A-41.
- Lokasi GPS opsional (A-42, T-02).

### AP-04 Scan QR rumah
- Membuka kamera, memindai QR, memvalidasi token dari data lokal (bisa offline), lalu membuka form pencatatan rumah tersebut.
- Menampilkan pesan jelas jika QR tidak dikenal, sudah dicabut, atau rumah sudah tercatat pada periode ini.

### AP-05 Pencatatan jimpitan
- Form: info rumah, nominal tagihan (snapshot default), nominal diterima (bisa diubah, K-12), status (K-13, A-21), dan catatan (wajib sesuai A-23).
- Input manual tanpa QR tersedia dengan alasan wajib (QR rusak/hilang).
- Disimpan ke SQLite terlebih dahulu, lalu masuk antrean sinkronisasi.

### AP-06 Daftar rumah
- Daftar rumah aktif dengan pencarian dan filter zona, serta penanda sudah/belum dicatat pada periode berjalan.

### AP-07 Riwayat pencatatan
- Riwayat pencatatan petugas per periode, dengan status sinkron per item (tertunda/terkirim/konflik/ditolak).

### AP-08 Rekap tugas
- Ringkasan tugas: jumlah per status dan total uang.
- **Serahkan tugas**: isi jumlah uang yang diserahkan. Tombol ini memerlukan semua data sudah tersinkron dan koneksi online.
- Melihat hasil verifikasi atau alasan penolakan.

### AP-09 Sinkronisasi offline
- Sinkron otomatis saat koneksi tersedia, serta sinkron manual.
- *Pull*: data master (rumah, QR aktif, jadwal, periode) dan status tugas.
- *Push*: pencatatan dan absensi tertunda, secara idempoten (lihat dokumen arsitektur).
- Menampilkan hasil per item, termasuk konflik dan penolakan.

## 6. Kebutuhan non-fungsional

| Kode | Kebutuhan |
|------|-----------|
| NF-01 | **Offline-first**: semua fitur Android kecuali login, absensi online, dan serah tugas harus berfungsi tanpa internet (K-45). |
| NF-02 | **Ringan**: backend harus nyaman berjalan di STB dengan RAM 2 GB untuk sekitar 5–10 pengguna bersamaan. |
| NF-03 | **Integritas data keuangan**: uang dalam bilangan bulat, kas append-only, audit log tidak dapat diubah. |
| NF-04 | **Keamanan**: HTTPS wajib, password di-hash (bcrypt/argon2), rate limiting, dan otorisasi berbasis peran di server. |
| NF-05 | **Ketersediaan**: target layanan berjalan baik di rumah; backup harian dan pemulihan ≤ 1 jam dari backup. |
| NF-06 | **Kemudahan penggunaan**: UI Android dengan tombol besar, langkah minimal (scan → isi → simpan), dan dapat dipakai malam hari. |
| NF-07 | **Kompatibilitas Android**: minimal Android 8.0 (API 26). |
| NF-08 | **Kemudahan pemeliharaan**: kode modular per domain, tes otomatis untuk aturan bisnis inti, dan dokumentasi dalam Bahasa Indonesia. |
| NF-09 | **Privasi**: minimisasi data pribadi (A-07), akses data warga hanya oleh peran yang berhak. |

## 7. Alur bisnis utama

```mermaid
flowchart TD
    A[Scheduler membuat periode mingguan] --> B[Admin membuat jadwal petugas]
    B --> C[Petugas sinkron data master ke HP]
    C --> D[Petugas absen masuk - waktu server]
    D --> E[Scan QR rumah]
    E --> F[Isi nominal & status]
    F --> G[(SQLite lokal)]
    G -->|online| H[Sinkron ke server]
    H --> E
    H --> I[Petugas absen pulang]
    I --> J[Petugas serahkan tugas + uang]
    J --> K{Admin verifikasi}
    K -->|Ditolak| L[Petugas revisi] --> J
    K -->|Disetujui| M[Kas masuk otomatis - terverifikasi]
    M --> N[Laporan & saldo kas]
    N --> O[Admin tutup periode]
```

## 8. Siklus status

### Tugas petugas
```mermaid
stateDiagram-v2
    [*] --> berlangsung
    berlangsung --> diserahkan: petugas serahkan
    diserahkan --> diverifikasi: admin setujui
    diserahkan --> ditolak: admin tolak
    ditolak --> diserahkan: petugas serahkan ulang
    berlangsung --> dibatalkan: admin batalkan jadwal
    diverifikasi --> [*]
```

### Transaksi kas
```mermaid
stateDiagram-v2
    [*] --> draft: transaksi manual
    [*] --> diverifikasi: dari verifikasi tugas
    draft --> diverifikasi: admin verifikasi
    draft --> dibatalkan: admin batalkan
    diverifikasi --> diverifikasi: dibalik (transaksi pembalik baru)
```

### Status data pencatatan (teknis)
- `aktif`: pencatatan yang berlaku (maksimal 1 per rumah per periode).
- `konflik`: pencatatan ganda dari sinkronisasi dan menunggu keputusan Admin.
- `dibatalkan`: dibatalkan Admin dengan alasan.
