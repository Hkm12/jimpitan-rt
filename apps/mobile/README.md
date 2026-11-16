# Aplikasi Petugas — Flutter (Android)

> **Status:** belum dibuat (placeholder). Proyek Flutter akan dibuat di folder ini pada **Tahap 4**.

## Tanggung jawab
- Aplikasi untuk **Petugas saja** (K-05), minimal Android 8.0 (API 26).
- Fitur AP-01 sampai AP-09 (lihat [PROJECT_SPEC.md §5.2](../../PROJECT_SPEC.md#52-android-petugas)).
- **Offline-first** (K-45): UI membaca dari SQLite terenkripsi; jaringan dipakai untuk sinkronisasi.

## Rencana struktur
Lihat [docs/02-arsitektur.md §2.3](../../docs/02-arsitektur.md#23-android--flutter) dan desain sinkronisasi di [§3](../../docs/02-arsitektur.md#3-desain-sinkronisasi-offline).

## Acuan
- Kontrak sinkronisasi: [docs/05-api-konvensi.md §6](../../docs/05-api-konvensi.md#6-kontrak-sinkronisasi-rancangan)
- Keamanan Android: [docs/04-keamanan-risiko.md §3.7](../../docs/04-keamanan-risiko.md#37-android)
