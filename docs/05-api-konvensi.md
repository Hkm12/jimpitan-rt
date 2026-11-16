# 05 — Konvensi API

Dokumen ini menetapkan aturan bersama untuk backend, Web Admin, dan Android.
Endpoint yang **sudah dibuat** (Tahap 1) ditandai di [`apps/backend/README.md`](../apps/backend/README.md#endpoint-tahap-1).
Daftar endpoint di bawah adalah **rancangan awal**. Detail request/response per endpoint akan didokumentasikan (OpenAPI) saat tahap coding.

## 1. Dasar

| Aspek | Aturan |
|-------|--------|
| Base path | `/api/v1` |
| Format | JSON (`Content-Type: application/json`), UTF-8 |
| Penamaan field | `snake_case`, Bahasa Indonesia (mengikuti kolom database) |
| Waktu | ISO 8601 dengan offset, misalnya `2026-11-16T19:30:00+07:00`. Server mengirim dalam WIB, menerima dalam offset apa pun |
| Tanggal | `YYYY-MM-DD` |
| Uang | Integer rupiah, misalnya `2000` (bukan `"2.000"` atau `2000.00`) |
| ID | UUID string |
| Bahasa pesan | Bahasa Indonesia |
| Versi | Perubahan yang merusak kompatibilitas dibuat di `/api/v2`; Android memeriksa `/api/v1/mobile/versi` |

## 2. Autentikasi

| Klien | Mekanisme | Header/Cookie |
|-------|-----------|---------------|
| Web Admin | Sanctum SPA (cookie sesi) | `GET /sanctum/csrf-cookie`, lalu cookie `XSRF-TOKEN` dikirim sebagai header `X-XSRF-TOKEN` |
| Android | Sanctum personal access token | `Authorization: Bearer <token>`, `X-Device-Id: <device_id>` |

## 3. Format respons

**Sukses (tunggal):**
```json
{
  "data": { "id": "…", "kode_rumah": "A-01", "nominal_default": 2000 }
}
```

**Sukses (daftar dengan paginasi):**
```json
{
  "data": [ { "…": "…" } ],
  "meta": { "halaman": 1, "per_halaman": 25, "total": 120, "total_halaman": 5 }
}
```

**Error:**
```json
{
  "error": {
    "kode": "VALIDASI_GAGAL",
    "pesan": "Data yang dikirim tidak valid.",
    "detail": { "nominal_diterima": ["Nominal diterima wajib diisi."] }
  }
}
```

| HTTP | `kode` contoh | Kapan |
|------|---------------|-------|
| 400 | `PERMINTAAN_TIDAK_VALID` | Format request salah |
| 401 | `TIDAK_TERAUTENTIKASI`, `TOKEN_DICABUT`, `LOGIN_GAGAL` | Belum login, token habis/dicabut, username/password salah |
| 403 | `WAJIB_GANTI_PASSWORD`, `AKUN_NONAKTIF` | Harus ganti password dulu (A-60); akun dinonaktifkan |
| 419 | `CSRF_TIDAK_VALID` | Token CSRF Web Admin kedaluwarsa |
| 403 | `AKSES_DITOLAK`, `PERAN_TIDAK_SESUAI` | Tidak berhak; petugas mencoba login web |
| 404 | `TIDAK_DITEMUKAN` | Data tidak ada atau bukan milik pengguna |
| 409 | `KONFLIK_STATUS`, `PERIODE_DITUTUP`, `TUGAS_TERKUNCI`, `PERANGKAT_LAIN_AKTIF`, `ZONA_MASIH_DIPAKAI` | Aksi tidak sesuai status/aturan saat ini |
| 422 | `VALIDASI_GAGAL` | Validasi field |
| 426 | `VERSI_APLIKASI_USANG` | Versi Android di bawah minimum |
| 429 | `TERLALU_BANYAK_PERMINTAAN` | Rate limit |
| 503 | `JAM_SERVER_BELUM_SINKRON` | NTP belum sinkron sehingga absensi ditolak (R-13) |

## 4. Paginasi, filter, urutan

- `?halaman=1&per_halaman=25` (maks 100)
- Filter: `?filter[status]=diserahkan&filter[periode_id]=…`
- Pencarian: `?cari=mawar`
- Urutan: `?urut=-created_at` (tanda `-` = menurun)

## 5. Rancangan endpoint

### 5.1 Umum
| Method | Path | Keterangan |
|--------|------|------------|
| GET | `/api/v1/waktu-server` | Waktu server + status NTP (untuk offset) |
| GET | `/api/v1/health` | Health check (database, NTP), hanya ringkas; 503 bila ada gangguan |

### 5.2 Web Admin — prefix `/api/v1/admin` (peran `super_admin`)
| Method | Path | Keterangan |
|--------|------|------------|
| POST | `/auth/login`, `/auth/logout` | Login/logout sesi |
| GET | `/auth/saya` | Profil akun |
| PUT | `/auth/password` | Ganti password |
| GET | `/dashboard` | Ringkasan |
| CRUD | `/admin-pengguna` | Akun Super Admin; `POST /admin-pengguna/{id}/reset-password` |
| CRUD | `/petugas` | Akun petugas; `POST /petugas/{id}/reset-password` |
| GET/DELETE | `/petugas/{id}/perangkat`, `/perangkat/{id}` | Lihat/cabut perangkat |
| CRUD | `/zona` | Zona |
| CRUD | `/rumah` | Rumah; `POST /rumah/impor` (CSV); `GET /rumah/{id}/riwayat-nominal` |
| GET | `/rumah/{id}/qr` | Riwayat QR rumah |
| POST | `/qr/buat-massal` | Buat QR untuk semua rumah (bukan tidak_aktif) yang belum punya QR aktif |
| POST | `/rumah/{id}/qr` | Buat/ganti QR (mencabut QR lama) |
| POST | `/qr/{id}/cabut` | Cabut QR |
| POST | `/qr/cetak` | PDF label QR (banyak rumah) |
| GET/POST | `/periode` | Daftar/buat periode |
| POST | `/periode/{id}/tutup` | Tutup periode |
| CRUD | `/jadwal` | Jadwal petugas; `POST /jadwal/salin` (dari minggu lalu) |
| GET | `/absensi` | Daftar absensi |
| POST | `/absensi/{id}/konfirmasi` | Konfirmasi absensi `perlu_tinjauan` |
| GET | `/pencatatan` | Daftar pencatatan (filter periode/rumah/petugas/status) |
| POST | `/pencatatan/{id}/batalkan` | Batalkan dengan alasan |
| POST | `/pencatatan/{id}/selesaikan-konflik` | Pilih pencatatan yang berlaku |
| GET | `/tugas` | Daftar tugas (filter status) |
| GET | `/tugas/{id}` | Detail tugas + pencatatan |
| POST | `/tugas/{id}/verifikasi` | `{keputusan, uang_diterima_admin, catatan}` |
| CRUD | `/kategori-kas` | Kategori (kategori sistem tidak dapat dihapus) |
| GET/POST | `/kas` | Daftar/buat draft |
| PUT/DELETE | `/kas/{id}` | Ubah/hapus **hanya draft** |
| POST | `/kas/{id}/verifikasi` | Draft → diverifikasi |
| POST | `/kas/{id}/batalkan` | Draft → dibatalkan |
| POST | `/kas/{id}/balik` | Buat transaksi pembalik (alasan wajib) |
| GET | `/kas/saldo` | Saldo saat ini |
| GET | `/laporan/jimpitan`, `/laporan/tunggakan`, `/laporan/petugas`, `/laporan/kas` | Laporan; `?format=pdf\|xlsx` |
| GET/PUT | `/pengaturan` | Pengaturan; PUT `{pengaturan: [{kunci, nilai}]}` |
| GET | `/audit-log` | Audit log (read-only) |

### 5.3 Android — prefix `/api/v1/mobile` (peran `petugas`)
| Method | Path | Keterangan |
|--------|------|------------|
| GET | `/versi` | Versi minimum aplikasi (tanpa login) |
| POST | `/auth/login` | `{username, password, device_id, nama_perangkat?, versi_aplikasi?, paksa?}` → token. `409 PERANGKAT_LAIN_AKTIF` jika akun aktif di HP lain; kirim ulang dengan `paksa: true` untuk mencabut HP lama |
| POST | `/auth/logout` | Cabut token perangkat ini |
| PUT | `/auth/password` | Ganti password |
| GET | `/auth/saya` | Profil petugas (jadwal hari ini ditambahkan di Tahap 2) |
| GET | `/sync/pull?cursor=` | Perubahan data master & status sejak cursor |
| POST | `/sync/push` | Batch pencatatan & absensi tertunda (lihat §6) |
| POST | `/absensi/masuk`, `/absensi/pulang` | `{jadwal_id, waktu_perangkat}`, waktu dari server |
| GET | `/tugas/{id}/rekap` | Rekap tugas |
| POST | `/tugas/{id}/serahkan` | `{uang_diserahkan, catatan?}`, hanya jika semua data sudah tersinkron |

## 6. Kontrak sinkronisasi (rancangan)

**Push request:**
```json
{
  "batch_id": "0193…",
  "dikirim_at_perangkat": "2026-11-16T21:05:00+07:00",
  "items": [
    {
      "jenis": "pencatatan",
      "id": "0193…",
      "versi": 1,
      "data": {
        "tugas_id": "…", "rumah_id": "…", "qr_token": "JRT1:…",
        "nominal_tagihan": 2000, "nominal_diterima": 1000,
        "status": "sebagian", "metode_input": "scan_qr",
        "catatan": "Uang kecil kurang", "dicatat_at_perangkat": "2026-11-16T20:41:12+07:00"
      }
    },
    {
      "jenis": "absensi",
      "id": "0193…",
      "data": { "jadwal_id": "…", "aksi": "masuk", "waktu_perangkat": "…", "offset_server_ms": -4200 }
    }
  ]
}
```

**Push response:**
```json
{
  "data": {
    "batch_id": "0193…",
    "waktu_server": "2026-11-16T21:05:02+07:00",
    "hasil": [
      { "id": "0193…", "hasil": "diterima" },
      { "id": "0193…", "hasil": "konflik", "kode": "RUMAH_SUDAH_DICATAT", "pesan": "Rumah A-01 sudah dicatat oleh petugas lain." }
    ]
  }
}
```

`hasil` ∈ `diterima` | `duplikat` | `konflik` | `ditolak`. Batch tidak bersifat all-or-nothing: setiap item diproses dalam transaksi masing-masing.

**Pull response:**
```json
{
  "data": {
    "cursor": "2026-11-16T21:05:02.123456Z",
    "waktu_server": "2026-11-16T21:05:02+07:00",
    "rumah": [ ], "qr": [ ], "zona": [ ], "periode": [ ], "jadwal": [ ], "tugas": [ ], "pencatatan_status": [ ],
    "dihapus": { "rumah": ["…"], "qr": ["…"] }
  }
}
```
