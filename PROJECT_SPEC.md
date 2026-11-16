# PROJECT_SPEC — Jimpitan RT

| | |
|---|---|
| **Nama proyek** | Jimpitan RT |
| **Jenis** | Sistem digital pengelolaan jimpitan mingguan dan kas RT |
| **Versi dokumen** | 1.0 |
| **Tanggal** | 16 November 2026 |
| **Status** | Semua tahap pengembangan selesai; menunggu uji coba di STB & HP petugas |

Dokumen ini adalah ringkasan spesifikasi utama. Rincian ada di folder [`docs/`](docs/):

| Dokumen | Isi |
|---------|-----|
| [00-keputusan-dan-asumsi.md](docs/00-keputusan-dan-asumsi.md) | **Acuan tunggal** keputusan (K), asumsi (A), dan pertanyaan terbuka (T) |
| [01-analisis-kebutuhan.md](docs/01-analisis-kebutuhan.md) | Aktor, hak akses, kebutuhan fungsional & non-fungsional, alur bisnis |
| [02-arsitektur.md](docs/02-arsitektur.md) | Arsitektur sistem, struktur kode, desain sinkronisasi offline, deployment |
| [03-database.md](docs/03-database.md) | ERD, daftar tabel, aturan integritas, hasil uji skema |
| [04-keamanan-risiko.md](docs/04-keamanan-risiko.md) | Daftar risiko, mitigasi, checklist keamanan |
| [05-api-konvensi.md](docs/05-api-konvensi.md) | Konvensi REST, format respons, rancangan endpoint, kontrak sync |
| [database/schema-draft.sql](docs/database/schema-draft.sql) | Draf DDL PostgreSQL (sudah diuji) |

---

## 1. Tujuan

1. Memastikan setiap rumah didatangi setiap minggu dengan bukti scan QR.
2. Mencatat nominal jimpitan per rumah secara akurat, termasuk kondisi sebagian, belum bayar, dan rumah kosong.
3. Memastikan uang dari petugas **diverifikasi** sebelum masuk kas RT.
4. Menyediakan buku kas yang **tidak dapat dimanipulasi**, dengan jejak audit lengkap.
5. Mempercepat rekap dan laporan untuk pengurus RT.

## 2. Ruang lingkup tahap pertama

**Termasuk**
- Web Admin untuk Super Admin: dashboard, rumah, petugas, jadwal, absensi, QR, jimpitan mingguan, verifikasi, kas, laporan, pengaturan, dan audit log.
- Aplikasi Android untuk Petugas: login, dashboard, absensi, scan QR, pencatatan, daftar rumah, riwayat, rekap tugas, dan sinkronisasi offline.
- Backend REST API dan database PostgreSQL.
- Deployment ke STB Home Server beserta backup.

**Tidak termasuk** (K-07, K-08, K-01)
- Akun warga dan transparansi publik.
- QRIS atau pembayaran otomatis.
- Multi-RT/RW.
- Peran admin bertingkat, aplikasi iOS, dan notifikasi WhatsApp/SMS.

## 3. Pengguna

| Peran | Kanal | Ringkasan hak |
|-------|-------|---------------|
| Super Admin (boleh lebih dari satu, hak sama) | Web Admin saja | Mengelola seluruh data, verifikasi, dan kas |
| Petugas | Android saja | Absensi, pencatatan, dan rekap **tugas sendiri** |

Matriks lengkap ada di [01-analisis-kebutuhan.md §3](docs/01-analisis-kebutuhan.md#3-matriks-hak-akses).

## 4. Aturan bisnis inti

| # | Aturan | Rujukan |
|---|--------|---------|
| 1 | Jimpitan diambil **sekali seminggu**. Periode berjalan Senin–Minggu WIB. | K-10, A-10 |
| 2 | Setiap rumah punya **nominal default** sendiri, diatur Admin. | K-11 |
| 3 | Saat pencatatan, tagihan = snapshot nominal default; petugas mengisi **nominal diterima** yang boleh berbeda. | K-12, A-20 |
| 4 | Status: **terkumpul**, **sebagian**, **belum bayar**, **tidak ada penghuni**, dan harus konsisten dengan nominal. | K-13, A-21 |
| 5 | Catatan wajib jika nominal berbeda dari tagihan atau input dilakukan tanpa QR. | A-23 |
| 6 | Satu rumah hanya punya **satu pencatatan aktif per periode**; data ganda menjadi `konflik`. | A-24 |
| 7 | Petugas menyerahkan tugas, lalu Admin **memverifikasi**. Hanya hasil yang disetujui yang masuk kas, sebesar uang yang benar-benar diterima Admin. | K-14, A-31–A-33 |
| 8 | Transaksi kas terverifikasi **tidak boleh dihapus/diubah**; koreksi hanya dengan transaksi pembalik. | K-20, A-30, A-35 |
| 9 | Saldo kas dihitung dari transaksi terverifikasi dan tidak disimpan. | A-36 |
| 10 | Absensi masuk/pulang memakai **waktu server**; boleh offline dengan tinjauan Admin. Tanpa GPS. | K-30, K-32, K-33, A-41 |
| 11 | Setiap rumah punya **token QR acak** yang dapat dicabut, maksimal satu aktif. | K-31, A-50, A-51 |
| 12 | Semua aksi penting tercatat di **audit log** yang tidak dapat diubah. | NF-03 |

## 5. Fitur

### 5.1 Web Admin (Super Admin)
| Kode | Fitur |
|------|-------|
| WA-01 | Autentikasi |
| WA-02 | Dashboard |
| WA-03 | Manajemen rumah & zona |
| WA-04 | Manajemen petugas & perangkat |
| WA-05 | Manajemen akun Super Admin |
| WA-06 | Jadwal petugas |
| WA-07 | Absensi petugas |
| WA-08 | Pengelolaan QR rumah |
| WA-09 | Pengelolaan jimpitan mingguan |
| WA-10 | Verifikasi hasil tugas |
| WA-11 | Kas masuk & keluar |
| WA-12 | Laporan |
| WA-13 | Pengaturan & audit log |

### 5.2 Android (Petugas)
| Kode | Fitur |
|------|-------|
| AP-01 | Login |
| AP-02 | Dashboard |
| AP-03 | Absensi masuk & pulang |
| AP-04 | Scan QR rumah |
| AP-05 | Pencatatan jimpitan |
| AP-06 | Daftar rumah |
| AP-07 | Riwayat pencatatan |
| AP-08 | Rekap tugas & penyerahan |
| AP-09 | Sinkronisasi offline |

Detail per fitur ada di [01-analisis-kebutuhan.md §4–5](docs/01-analisis-kebutuhan.md#4-kebutuhan-fungsional--web-admin).

## 6. Kebutuhan non-fungsional (ringkas)

- **Offline-first** di Android (NF-01).
- **Ringan**: berjalan di STB dengan RAM 2 GB (NF-02).
- **Integritas keuangan** ditegakkan sampai level database (NF-03).
- **Keamanan**: HTTPS, hash password, rate limiting, dan otorisasi di server (NF-04).
- **Backup** harian di luar STB; pemulihan ≤ 1 jam (NF-05).
- **Mudah dipakai** petugas di malam hari (NF-06).
- Minimal **Android 8.0** (NF-07).
- **Privasi** sesuai UU PDP (NF-09).

## 7. Teknologi

| Lapisan | Teknologi | Catatan |
|---------|-----------|---------|
| Backend | Laravel 13 (PHP ≥ 8.3), Sanctum 4 | Modular per domain, Action class |
| Web Admin | React + TypeScript, Vite, React Router, TanStack Query, React Hook Form + Zod | Disajikan dari domain yang sama dengan API |
| Android | Flutter, Riverpod, drift + SQLCipher, dio, mobile_scanner | Offline-first |
| Database | PostgreSQL 16+ | Constraint & trigger untuk integritas |
| Server | Linux arm64 di STB, Nginx, PHP-FPM, systemd | Cloudflare Tunnel, backup terenkripsi |

Versi pasti setiap paket dikunci saat setup awal setiap aplikasi.

## 8. Tahapan pengerjaan (usulan)

| Tahap | Cakupan | Hasil |
|-------|---------|-------|
| **0. Perencanaan** ✅ | Analisis, arsitektur, database, keamanan, struktur repo | Dokumen ini |
| **1. Fondasi backend** ✅ | Setup Laravel + PostgreSQL, struktur modul, auth (admin & mobile), pengguna, rumah, zona, QR, pengaturan, audit log, migration dari draf skema | API master data + tes |
| **2. Operasional backend** ✅ | Periode, jadwal, tugas, absensi, pencatatan, endpoint sync push/pull | API operasional + tes idempotensi & konflik |
| **3. Web Admin** ✅ | Setup React, login, layout, master data, jadwal, cetak QR PDF, impor rumah CSV (A-86) | Admin dapat menyiapkan data |
| **4. Android** ✅ (kode & tes; uji di HP menunggu build APK) | Setup Flutter, login, SQLite, sync engine, absensi, scan QR, pencatatan, riwayat, rekap | APK uji coba |
| **5. Verifikasi, kas, laporan** ✅ | Verifikasi tugas → kas, buku kas & pembalikan, laporan, dashboard | Alur lengkap end-to-end |
| **6. Deploy & uji coba** ✅ (skrip & panduan; uji coba lapangan menunggu STB) | Instalasi STB, Cloudflare Tunnel, backup & uji restore, uji coba dengan petugas | Rilis v1.0 |

Setiap tahap dimulai **setelah persetujuan** pemilik proyek.

## 9. Kriteria selesai (Definition of Done) per fitur

- Aturan bisnis terkait (K/A) sudah diterapkan dan memiliki tes otomatis.
- Otorisasi peran sudah diuji, termasuk kasus akses ilegal.
- Aksi penting tercatat di audit log.
- Pesan dan label dalam Bahasa Indonesia.
- Dokumentasi endpoint diperbarui.
- Tidak ada secret di repository.

## 10. Pertanyaan terbuka

Lihat [00-keputusan-dan-asumsi.md §4](docs/00-keputusan-dan-asumsi.md#4-pertanyaan-terbuka-t). T-01 dan T-02 sudah terjawab (K-32, K-33). Sisa pertanyaan tidak memblokir Tahap 1–2.
