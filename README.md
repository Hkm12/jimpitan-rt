# Jimpitan RT

Sistem digital untuk mengelola **jimpitan mingguan** dan **kas RT**.

Petugas mencatat jimpitan dari rumah ke rumah menggunakan aplikasi Android yang memindai QR setiap rumah dan tetap bisa dipakai tanpa internet.
Pengurus RT (Super Admin) memverifikasi hasilnya melalui Web Admin sebelum uang dicatat ke buku kas.

> **Status proyek: semua tahap pengembangan selesai (v1.0-rc).**
> Backend, Web Admin, aplikasi Android, dan skrip deploy STB sudah dibuat dan lulus tes otomatis.
> Tersisa: build APK & uji di HP petugas, lalu pemasangan dan uji coba di STB (lihat "Langkah berikutnya").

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
│   ├── PANDUAN-PENGGUNAAN.md       # Panduan praktis pengurus & petugas
│   └── database/schema-draft.sql   # Draf skema PostgreSQL
├── apps/
│   ├── backend/              # Laravel REST API
│   ├── web-admin/            # React + TypeScript (Super Admin)
│   └── mobile/               # Flutter Android (Petugas)
└── infra/                    # Deploy STB: Nginx, systemd, backup, skrip
    ├── nginx/
    ├── backup/
    └── scripts/
```

## Mulai membaca

> **Pengurus RT & petugas:** baca [`docs/PANDUAN-PENGGUNAAN.md`](docs/PANDUAN-PENGGUNAAN.md) — cara menjalankan, update, akun, penarikan, setoran, kas, denda, uji coba APK, dan mengatasi kendala.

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

Cara menjalankan setiap aplikasi ada di README masing-masing:
[`apps/backend`](apps/backend/README.md) · [`apps/web-admin`](apps/web-admin/README.md) · [`apps/mobile`](apps/mobile/README.md) · [`infra`](infra/README.md).

## Status pengujian

| Bagian | Pemeriksaan otomatis |
|--------|----------------------|
| Backend | 135 tes fitur (PHPUnit + PostgreSQL), Pint |
| Web Admin | ESLint, `tsc`, 63 tes Vitest, build; smoke test E2E Playwright terhadap backend asli |
| Android | `flutter analyze` 0 issue, 95 tes (termasuk paritas aturan dengan PHP, DB terenkripsi, migrasi skema); uji integrasi terhadap backend asli |
| Infra | Siklus backup → restore → verifikasi diuji; `nginx -t`; `systemd-analyze verify` |

CI GitHub Actions (`.github/workflows/ci.yml`) menjalankan semuanya dan **membuat APK** setiap push ke `main` (unduh dari tab *Actions* → artefak `apk-petugas`).

## Langkah berikutnya (perlu tindakan pengurus)

1. **APK:** unduh artefak `apk-petugas` dari GitHub Actions, uji di 1–2 HP petugas. Untuk rilis resmi, siapkan keystore (lihat `apps/mobile/README.md`).
2. **STB:** ikuti `infra/README.md` (provisioning, SSD, Cloudflare Tunnel, backup).
3. **Uji coba lapangan** satu minggu dengan 1–2 petugas sebelum dipakai penuh.
4. Jawab pertanyaan terbuka yang tersisa di `docs/00-keputusan-dan-asumsi.md` §4 (T-03..T-07).

## Konvensi

- **Bahasa:** dokumentasi, UI, nama tabel/kolom, dan field API memakai Bahasa Indonesia. Nama class/method mengikuti konvensi framework.
- **Uang:** integer rupiah. **Waktu:** disimpan UTC, ditampilkan WIB.
- **Commit:** pesan singkat dan jelas, misalnya `feat(backend): tambah modul rumah` atau `docs: perbarui asumsi absensi`.
- **Secret:** jangan pernah meng-commit `.env`, keystore Android, atau kunci backup.

## Lisensi

Belum ditentukan.
