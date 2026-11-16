# Jimpitan RT

Sistem digital untuk mengelola **jimpitan mingguan** dan **kas RT**.

Petugas mencatat jimpitan dari rumah ke rumah menggunakan aplikasi Android yang memindai QR setiap rumah dan tetap bisa dipakai tanpa internet.
Pengurus RT (Super Admin) memverifikasi hasilnya melalui Web Admin sebelum uang dicatat ke buku kas.

> **Status proyek: Tahap 2 selesai — backend fondasi & operasional.**
> Backend Laravel sudah berisi autentikasi, pengguna, rumah, zona, QR, periode, jadwal, absensi, pencatatan jimpitan,
> dan sinkronisasi offline untuk Android, beserta tes otomatis. Verifikasi, kas, dan laporan dikerjakan di Tahap 5.
> Web Admin dan aplikasi Android belum dibuat.

---

## Komponen

| Komponen | Folder | Teknologi | Pengguna |
|----------|--------|-----------|----------|
| Backend REST API | [`apps/backend`](apps/backend) | Laravel 13 + PostgreSQL | — (cara menjalankan ada di README-nya) |
| Web Admin | [`apps/web-admin`](apps/web-admin) | React + TypeScript | Super Admin |
| Aplikasi Petugas | [`apps/mobile`](apps/mobile) | Flutter (Android) + SQLite | Petugas |
| Infrastruktur | [`infra`](infra) | Nginx, systemd, backup, Cloudflare Tunnel | Server STB |

```
Web Admin (React) ──┐
                    ├── HTTPS ──► Nginx ──► Laravel API ──► PostgreSQL
Android (Flutter) ──┘                         (STB Home Server)
   └─ SQLite lokal (offline-first)
```

## Struktur repository

```
jimpitan-rt/
├── README.md                 # Dokumen ini
├── PROJECT_SPEC.md           # Ringkasan spesifikasi proyek
├── docs/
│   ├── 00-keputusan-dan-asumsi.md   # Acuan tunggal keputusan & asumsi
│   ├── 01-analisis-kebutuhan.md
│   ├── 02-arsitektur.md
│   ├── 03-database.md
│   ├── 04-keamanan-risiko.md
│   ├── 05-api-konvensi.md
│   └── database/schema-draft.sql   # Draf skema PostgreSQL
├── apps/
│   ├── backend/              # Laravel REST API (Tahap 1–2 ✅)
│   ├── web-admin/            # React + TypeScript (belum dibuat)
│   └── mobile/               # Flutter Android (belum dibuat)
└── infra/                    # Konfigurasi server STB (belum dibuat)
    ├── nginx/
    ├── backup/
    └── scripts/
```

## Mulai membaca

1. [`PROJECT_SPEC.md`](PROJECT_SPEC.md) berisi gambaran lengkap, ruang lingkup, aturan bisnis, dan tahapan.
2. [`docs/00-keputusan-dan-asumsi.md`](docs/00-keputusan-dan-asumsi.md) berisi semua keputusan yang menjadi acuan coding.
3. Dokumen `docs/01`–`05` berisi detail per topik.

## Ringkasan alur

1. Sistem membuat **periode mingguan**, lalu Admin menyusun **jadwal petugas**.
2. Petugas **absen masuk** (waktu server), lalu **scan QR** rumah dan mencatat nominal beserta status.
3. Data tersimpan di HP terlebih dahulu dan **disinkronkan** saat ada internet.
4. Petugas **absen pulang** dan **menyerahkan tugas** beserta uangnya.
5. Admin **memverifikasi**. Jika disetujui, sistem otomatis membuat **kas masuk**.
6. Buku kas tidak bisa dihapus; koreksi dilakukan dengan **transaksi pembalik**.

## Persyaratan pengembangan

| Alat | Versi minimum |
|------|---------------|
| PHP | 8.3 |
| Composer | 2.x |
| PostgreSQL | 16 |
| Node.js | LTS terbaru |
| Flutter SDK | stable terbaru |
| Android SDK | API 26+ (target API terbaru) |

Cara menjalankan backend ada di [`apps/backend/README.md`](apps/backend/README.md). Node.js dan Flutter baru diperlukan mulai Tahap 3 dan 4.

## Konvensi

- **Bahasa:** dokumentasi, UI, nama tabel/kolom, dan field API memakai Bahasa Indonesia. Nama class/method mengikuti konvensi framework.
- **Uang:** integer rupiah. **Waktu:** disimpan UTC, ditampilkan WIB.
- **Commit:** pesan singkat dan jelas, misalnya `feat(backend): tambah modul rumah` atau `docs: perbarui asumsi absensi`.
- **Secret:** jangan pernah meng-commit `.env`, keystore Android, atau kunci backup.

## Lisensi

Belum ditentukan.
