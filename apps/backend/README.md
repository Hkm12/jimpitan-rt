# Backend — Laravel REST API

> **Status:** belum dibuat (placeholder). Proyek Laravel akan dibuat di folder ini pada **Tahap 1**.

## Tanggung jawab
- Sumber kebenaran untuk semua aturan bisnis (status, verifikasi, kas).
- REST API `/api/v1/admin/*` untuk Web Admin dan `/api/v1/mobile/*` untuk Android.
- Autentikasi Sanctum: cookie sesi (web) dan token (Android).
- Scheduler: pembuatan periode mingguan, pembersihan token.

## Rencana struktur
Lihat [docs/02-arsitektur.md §2.1](../../docs/02-arsitektur.md#21-backend--laravel-rest-api).
Kode bisnis disusun per modul di `app/Modules/<Modul>/` dan use-case penting ditulis sebagai Action class.

## Acuan
- Skema database: [docs/03-database.md](../../docs/03-database.md) dan [schema-draft.sql](../../docs/database/schema-draft.sql)
- Konvensi API: [docs/05-api-konvensi.md](../../docs/05-api-konvensi.md)
- Checklist keamanan: [docs/04-keamanan-risiko.md §3](../../docs/04-keamanan-risiko.md#3-kebutuhan-keamanan-wajib-diterapkan-saat-coding)
