# Backend — Laravel REST API

Backend REST API untuk Jimpitan RT. Sumber kebenaran untuk semua aturan bisnis.

| | |
|---|---|
| **Status** | Tahap 1, 2, dan 5 selesai — seluruh API untuk Web Admin & Android tersedia |
| **Teknologi** | PHP 8.3+, Laravel 13, Laravel Sanctum 4, PostgreSQL 16 |
| **Tes** | 118 tes fitur (PHPUnit) memakai PostgreSQL |

## Menjalankan di lokal

Prasyarat: PHP ≥ 8.3 (ekstensi `pdo_pgsql`, `mbstring`, `intl`), Composer 2, dan PostgreSQL ≥ 16.

**1. Buat database dan user** (sekali saja):
```bash
sudo -u postgres psql -c "CREATE ROLE jimpitan LOGIN PASSWORD 'jimpitan_dev';"
```
```bash
sudo -u postgres psql -c "CREATE DATABASE jimpitan OWNER jimpitan;"
```
```bash
sudo -u postgres psql -c "CREATE DATABASE jimpitan_test OWNER jimpitan;"
```

**2. Siapkan aplikasi:**
```bash
cp .env.example .env
```
Isi `DB_PASSWORD` dan `JIMPITAN_ADMIN_PASSWORD` di `.env`, lalu jalankan:
```bash
composer setup
```
Perintah ini memasang dependensi, membuat `APP_KEY`, menjalankan migration, dan membuat pengaturan default serta Super Admin pertama.

**3. Data contoh (opsional, khusus pengembangan):**
```bash
php artisan db:seed --class=DataContohSeeder
```
Berisi 3 zona, 24 rumah beserta QR, petugas `petugas1` / `petugas2` (password `petugas123`), periode berjalan, dan jadwal hari ini untuk kedua petugas.

**4. Jalankan server:**
```bash
php artisan serve
```
API tersedia di `http://127.0.0.1:8000/api/v1`.

## Perintah penting

| Perintah | Fungsi |
|----------|--------|
| `php artisan test` | Menjalankan semua tes (database `jimpitan_test`) |
| `composer format` | Merapikan format kode (Laravel Pint) |
| `php artisan route:list --path=api` | Daftar endpoint |
| `php artisan migrate:fresh --seed` | Reset database lokal (data hilang) |
| `php artisan jimpitan:buat-periode` | Buat periode minggu ini & depan (juga otomatis tiap 00:05 WIB) |
| `php artisan schedule:run` | Dijalankan tiap menit oleh systemd timer di server |

## Struktur kode

```
app/
├── Core/                         # Kode lintas modul
│   ├── Audit/AuditLogger.php     # Pencatat audit log (append-only)
│   ├── Exceptions/               # AturanBisnisException + penerjemah ke format error API
│   ├── Http/Controllers/         # Base Controller (paginasi), UmumController (waktu server, health)
│   ├── Http/Middleware/          # peran:..., akun.siap, perangkat.aktif
│   ├── Http/Responses/           # ApiResponse: { data, meta } / { error }
│   └── Support/WaktuServer.php   # Waktu resmi server, format WIB, cek NTP
└── Modules/
    ├── Auth/                     # Login Web Admin (cookie sesi) & Android (token)
    ├── Pengguna/                 # Super Admin, Petugas, Perangkat
    ├── Rumah/                    # Rumah, Zona, Riwayat nominal
    ├── QrRumah/                  # Buat/ganti/cabut token QR
    ├── Pengaturan/               # Pengaturan key-value (daftar putih)
    ├── Audit/                    # Daftar audit log
    ├── Periode/                  # Periode mingguan + command jimpitan:buat-periode
    ├── Jadwal/                   # Jadwal, tugas, rekap & penyerahan tugas
    ├── Absensi/                  # Absen online/offline, konfirmasi Admin
    ├── Jimpitan/                 # Pencatatan: aturan status/nominal, konflik, pembatalan
    ├── Sinkronisasi/             # Pull inkremental & push idempoten Android
    ├── Verifikasi/               # Verifikasi tugas → kas masuk otomatis
    ├── Kas/                      # Buku kas, kategori, pembalikan, lampiran, saldo
    ├── Laporan/                  # Laporan JSON + ekspor CSV
    └── Dashboard/                # Ringkasan Web Admin
        (setiap modul: Http/{Controllers,Requests,Resources}, Models, Actions, Enums, Support)
routes/api.php                    # /api/v1 → api/v1/admin.php & api/v1/mobile.php
database/migrations/              # Diterjemahkan dari docs/database/schema-draft.sql
lang/id/validation.php            # Pesan validasi Bahasa Indonesia
tests/Feature/                    # Tes per modul
```

**Pola:**
- Controller dibuat tipis.
- Use-case penting ditulis sebagai *Action* yang dibungkus transaksi database.
- Aturan bisnis yang dilanggar dilempar sebagai `AturanBisnisException('KODE', 'pesan', status)`.

## Endpoint Tahap 1

Konvensi umum (format respons, error, paginasi) ada di [`docs/05-api-konvensi.md`](../../docs/05-api-konvensi.md).

**Umum (tanpa login):** `GET /waktu-server`, `GET /health`, `GET /mobile/versi`

**Web Admin** `/api/v1/admin` (cookie sesi Sanctum, peran `super_admin`)

| Endpoint | Fungsi |
|----------|--------|
| `POST auth/login`, `POST auth/logout`, `GET auth/saya`, `PUT auth/password` | Autentikasi |
| `admin-pengguna` (CRUD) + `POST admin-pengguna/{id}/reset-password` | Akun Super Admin |
| `petugas` (CRUD) + `POST petugas/{id}/reset-password` | Akun petugas |
| `GET petugas/{id}/perangkat`, `POST perangkat/{id}/cabut` | Perangkat petugas |
| `zona` (CRUD tanpa show) | Zona |
| `rumah` (CRUD) + `GET rumah/{id}/riwayat-nominal` | Rumah |
| `GET/POST rumah/{id}/qr`, `POST qr/buat-massal`, `POST qr/{id}/cabut` | QR rumah |
| `GET/PUT pengaturan` | Pengaturan |
| `GET audit-log` | Audit log |

**Android** `/api/v1/mobile` (Bearer token + header `X-Device-Id`, peran `petugas`)

| Endpoint | Fungsi |
|----------|--------|
| `POST auth/login` | `{username, password, device_id, nama_perangkat?, versi_aplikasi?, paksa?}` |
| `POST auth/logout`, `GET auth/saya`, `PUT auth/password` | Autentikasi |

### Tambahan Tahap 2

**Web Admin**

| Endpoint | Fungsi |
|----------|--------|
| `GET/POST periode`, `GET periode/{id}`, `POST periode/{id}/tutup`, `GET periode/{id}/rumah-belum-dicatat` | Periode mingguan |
| `jadwal` (CRUD, `DELETE` = batalkan), `POST jadwal/salin` | Jadwal petugas |
| `GET tugas`, `GET tugas/{id}` | Tugas petugas + rekap |
| `GET absensi`, `POST absensi/{id}/konfirmasi` | Absensi & tinjauan offline |
| `GET pencatatan`, `GET pencatatan/{id}`, `POST pencatatan/{id}/batalkan`, `POST pencatatan/{id}/selesaikan-konflik` | Pencatatan jimpitan |

**Android**

| Endpoint | Fungsi |
|----------|--------|
| `GET beranda` | Periode berjalan & jadwal hari ini |
| `GET sync/pull?cursor=`, `POST sync/push` | Sinkronisasi offline (kontrak: `docs/05-api-konvensi.md` §6) |
| `POST absensi/masuk`, `POST absensi/pulang` | Absensi online (waktu server) |
| `GET tugas/{id}/rekap`, `POST tugas/{id}/serahkan` | Rekap & penyerahan tugas |

### Tambahan Tahap 5

| Endpoint (Web Admin) | Fungsi |
|----------------------|--------|
| `GET dashboard` | Ringkasan dashboard |
| `GET/POST tugas/{id}/verifikasi` | Riwayat & keputusan verifikasi |
| `kategori-kas` (GET/POST/PUT/DELETE) | Kategori kas |
| `kas` (CRUD draft), `GET kas/saldo`, `POST kas/{id}/verifikasi\|batalkan\|balik`, `GET kas/{id}/lampiran` | Buku kas |
| `GET laporan/jimpitan\|tunggakan\|petugas\|kas` (+ `format=csv`) | Laporan |
| `POST rumah/impor`, `GET qr/label`, `POST qr/tandai-dicetak` | Impor rumah & cetak QR |

## Alur login Web Admin (SPA)

1. `GET /sanctum/csrf-cookie` mengirim cookie `XSRF-TOKEN`.
2. `POST /api/v1/admin/auth/login` dengan header `X-XSRF-TOKEN` (nilai cookie) dan `Referer`/`Origin` dari domain yang terdaftar di `SANCTUM_STATEFUL_DOMAINS`.
3. Request berikutnya cukup membawa cookie sesi dan header `X-XSRF-TOKEN`.

## Penegakan aturan (ringkas)

| Aturan | Tempat |
|--------|--------|
| Web hanya Super Admin, Android hanya Petugas (K-04, K-05) | Login + middleware `peran:` |
| Wajib ganti password awal (A-60) | Middleware `akun.siap` |
| Token terikat perangkat, satu perangkat aktif (A-61, A-63) | `LoginMobileAction` + middleware `perangkat.aktif` |
| Rate limit login 5/menit per username+IP (R-20) | `RateLimiter::for('login')` |
| Maks 1 QR aktif per rumah (A-51) | Partial unique index + `BuatQrRumahAction` |
| Riwayat perubahan nominal (R-09) | `SimpanRumahAction` |
| Audit log tidak bisa diubah/dihapus | Trigger PostgreSQL |
| Status ↔ nominal & catatan wajib pencatatan (A-21, A-23) | `AturanPencatatan` + CHECK constraint |
| Maks 1 pencatatan aktif per rumah per periode; sisanya konflik (A-24) | Partial unique index + `TerimaPencatatanAction` |
| Push idempoten (UUID + versi) | `TerimaPencatatanAction`, `CatatAbsensiAction` |
| Waktu absensi dari server; offline = estimasi + perlu tinjauan (K-30, K-32) | `CatatAbsensiAction` |
| Pencatatan terkunci setelah tugas diserahkan (A-27) | `TerimaPencatatanAction`, `SerahkanTugasAction` |
| Waktu disimpan UTC | Trait `SimpanWaktuUtc` di semua model |
| Verifikasi wajib sebelum masuk kas; kas = uang yang benar-benar diterima (K-14, A-32) | `VerifikasiTugasAction` |
| Kas terverifikasi tidak bisa dihapus/diubah; koreksi via pembalik (K-20, A-30) | Trigger PostgreSQL + `UbahStatusKasAction` |
| Satu tugas maks satu kas masuk, satu transaksi maks dibalik sekali | UNIQUE constraint |
| Minimal satu Super Admin aktif (R-29) | `UbahStatusSuperAdminAction` |
