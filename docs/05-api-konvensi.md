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
| 409 | `PERIODE_DITUTUP`, `TUGAS_TERKUNCI`, `PERANGKAT_LAIN_AKTIF`, `ZONA_MASIH_DIPAKAI`, `KAS_BUKAN_DRAFT`, `KAS_SUDAH_DIBALIK`, `TUGAS_BELUM_DISERAHKAN`, `MASIH_ADA_KONFLIK`, … | Aksi tidak sesuai status/aturan saat ini |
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
| GET | `/dashboard` | Saldo & kas bulan ini, progres periode berjalan, hal yang perlu tindakan, tren 8 periode |
| CRUD | `/admin-pengguna` | Akun Super Admin; `POST /admin-pengguna/{id}/reset-password` |
| CRUD | `/petugas` | Akun petugas; `POST /petugas/{id}/reset-password` |
| GET | `/petugas/{id}/perangkat` | Lihat perangkat petugas |
| POST | `/perangkat/{id}/cabut` | Cabut perangkat (token langsung tidak berlaku) |
| CRUD | `/zona` | Zona |
| CRUD | `/rumah` | Rumah; `GET /rumah/{id}/riwayat-nominal` |
| POST | `/rumah/impor` | Multipart `berkas` (CSV) + `pratinjau?` → `{dibuat, dilewati, galat, zona_baru}` (A-102). **Pengecualian format:** bila ada baris galat, status 422 dengan body `{data: {...}}` (bukan `{error}`) agar daftar galat per baris tetap terbaca |
| GET | `/rumah/{id}/qr` | Riwayat QR rumah |
| POST | `/qr/buat-massal` | Buat QR untuk semua rumah (bukan tidak_aktif) yang belum punya QR aktif |
| POST | `/rumah/{id}/qr` | Buat/ganti QR (mencabut QR lama) |
| POST | `/qr/{id}/cabut` | Cabut QR |
| GET | `/qr/label` | Data label QR untuk dicetak (`zona_id?`, `rumah_id[]?`, `belum_dicetak?`) (A-98) |
| POST | `/qr/tandai-dicetak` | `{qr_id: []}` |
| GET/POST | `/periode` | Daftar (dengan ringkasan) / buat periode `{tanggal?}` (idempoten) |
| GET | `/periode/{id}` | Detail + ringkasan (jumlah tercatat, total, konflik) |
| POST | `/periode/{id}/tutup` | Tutup periode (semua tugas diverifikasi/dibatalkan & tanpa konflik) |
| GET | `/periode/{id}/rumah-belum-dicatat` | Rumah aktif tanpa pencatatan aktif (A-26) |
| CRUD | `/jadwal` | Jadwal petugas (otomatis membuat tugas). `DELETE` = **batalkan** `{alasan?}`; hanya bila belum ada absensi/pencatatan |
| POST | `/jadwal/salin` | `{dari_periode_id, ke_periode_id}` → `{disalin, dilewati}` |
| GET | `/absensi` | Daftar absensi (filter `periode_id`, `petugas_id`, `status`) |
| POST | `/absensi/{id}/konfirmasi` | `{catatan, waktu_masuk?, waktu_pulang?}` — tinjau absensi offline / koreksi waktu |
| GET | `/pencatatan` | Daftar pencatatan (filter periode/rumah/petugas/tugas/status/status_data/metode) |
| GET | `/pencatatan/{id}` | Detail pencatatan |
| POST | `/pencatatan/{id}/batalkan` | Batalkan dengan alasan |
| POST | `/pencatatan/{id}/selesaikan-konflik` | Pilih pencatatan yang berlaku |
| GET | `/tugas` | Daftar tugas (filter status) |
| GET | `/tugas/{id}` | Detail tugas + jadwal/absensi + rekap + pencatatan |
| GET/POST | `/tugas/{id}/verifikasi` | Riwayat / keputusan `{keputusan: disetujui\|ditolak, uang_diterima_admin?, catatan?}` → tugas + verifikasi + kas |
| GET | `/denda?status=&petugas_id=&periode_id=` | Daftar denda + `meta.ringkasan` (jumlah & total belum dibayar, total lunas) (K-37) |
| POST | `/denda/proses` | Terbitkan denda yang jatuh tempo sekarang → `{diterbitkan, nominal}` |
| POST | `/denda/{id}/bayar` `{tanggal?}` / `/denda/{id}/bebaskan` `{alasan}` | Lunas (→ kas masuk "Denda petugas") / dibebaskan |
| GET | `/pantau?periode_id=&tanggal=` | Ringkasan semua regu pada satu tanggal: anggota, rumah sudah/belum ditarik + pencatat, total regu, setoran (K-36). Dipanggil berkala ±10 dtk |
| GET/POST | `/setoran-regu` | Daftar / buat setoran gabungan `{periode_id, tanggal_tugas, zona_id\|null, tugas_ids[], uang_diterima_admin, catatan?}` → satu kas masuk (K-35) |
| GET | `/setoran-regu/{id}` | Detail setoran + rincian per petugas + kas |
| GET/POST/PUT/DELETE | `/kategori-kas` | Kategori (kategori sistem tidak dapat diubah/dihapus; kategori terpakai hanya bisa dinonaktifkan) |
| GET/POST | `/kas` | Daftar (filter `dari, sampai, jenis, status, sumber, kategori_id, cari`) / buat draft (multipart bila ada `lampiran`) |
| GET | `/kas/{id}`, `/kas/{id}/lampiran` | Detail / unduh bukti |
| PUT/DELETE | `/kas/{id}` | Ubah/hapus **hanya draft** |
| POST | `/kas/{id}/verifikasi` | Draft → diverifikasi |
| POST | `/kas/{id}/batalkan` | Draft → dibatalkan |
| POST | `/kas/{id}/balik` | Buat transaksi pembalik (alasan wajib) |
| GET | `/kas/saldo` | Saldo per buku (`buku=kas_rt\|denda`, default kas_rt; `sampai?`) (K-38) |
| GET | `/laporan/jimpitan?periode_id=` | Rekap per rumah termasuk `tidak_didatangi` |
| GET | `/laporan/tunggakan`, `/laporan/petugas`, `/laporan/kas` `?dari=&sampai=` | Tunggakan per rumah, kinerja petugas, buku kas + saldo berjalan. Semua laporan mendukung `&format=csv` (A-99) |
| GET/PUT | `/pengaturan` | Pengaturan; PUT `{pengaturan: [{kunci, nilai}]}` |
| GET | `/audit-log` | Audit log (read-only) |

### 5.3 Android — prefix `/api/v1/mobile` (peran `petugas`)
| Method | Path | Keterangan |
|--------|------|------------|
| GET | `/versi` | Versi minimum aplikasi (tanpa login) |
| POST | `/auth/login` | `{username, password, device_id, nama_perangkat?, versi_aplikasi?, paksa?}` → token. `409 PERANGKAT_LAIN_AKTIF` jika akun aktif di HP lain; kirim ulang dengan `paksa: true` untuk mencabut HP lama |
| POST | `/auth/logout` | Cabut token perangkat ini |
| PUT | `/auth/password` | Ganti password |
| GET | `/auth/saya` | Profil petugas |
| GET | `/beranda` | Waktu server, periode berjalan, jadwal hari ini (+ tugas malam kemarin yang belum absen pulang) |
| GET | `/sync/pull?cursor=` | Perubahan data sejak cursor (lihat §6) |
| POST | `/sync/push` | Batch pencatatan & absensi offline, maks 200 item (lihat §6) |
| POST | `/absensi/masuk`, `/absensi/pulang` | **Online**: `{jadwal_id, id?, waktu_perangkat?}` — waktu resmi = waktu server. Hanya pada tanggal tugas atau sehari sesudahnya |
| GET | `/tugas/{id}/rekap` | Rekap tugas sendiri + `verifikasi_terakhir` (alasan bila ditolak) |
| GET | `/denda` | Denda milik petugas + `total_belum_dibayar` |
| GET | `/rekap-saya?dari=&sampai=` | Rekap absensi (hadir/tidak hadir/akan datang/%) + riwayat per jadwal dengan denda + tunggakan denda (K-39). Default 3 bulan terakhir s.d. 2 minggu ke depan |
| GET | `/tugas/{id}/regu` | Ringkasan regu tugas ini: anggota & total, rumah sudah/belum ditarik + pencatat, total regu, status regu, setoran (K-36). Dipanggil berkala ±15 dtk |
| POST | `/tugas/{id}/serahkan` | `{uang_diserahkan, jumlah_pencatatan, catatan?}`. Syarat: sudah absen pulang; `jumlah_pencatatan` = jumlah di server (`409 DATA_BELUM_TERSINKRON`); catatan wajib bila uang ≠ total tercatat |

## 6. Kontrak sinkronisasi

Desain lengkap: [02-arsitektur.md §3](02-arsitektur.md#3-desain-sinkronisasi-offline). Urutan di aplikasi: **push dulu, lalu pull**.

### 6.1 Push — `POST /api/v1/mobile/sync/push`

```json
{
  "batch_id": "0193…",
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
      "data": { "jadwal_id": "…", "aksi": "masuk", "waktu_perangkat": "2026-11-16T19:58:00+07:00", "offset_server_ms": 4200 }
    }
  ]
}
```

- `id` dibuat HP (UUID) dan tidak berubah. Setiap kali pencatatan diubah di HP, `versi` dinaikkan.
- `offset_server_ms` = waktu server − waktu HP (ms) dari sinkron terakhir. Waktu absensi offline = `waktu_perangkat + offset`, dibatasi ≤ waktu server.
- `nominal_tagihan` = nominal default rumah yang terlihat di HP. Server menerima nilai itu jika sama dengan nominal saat ini atau nominal yang berlaku sejak awal periode (A-87).
- Server memproses **absen masuk → pencatatan → absen pulang**, berapa pun urutan di array.

**Respons:**
```json
{
  "data": {
    "batch_id": "0193…",
    "waktu_server": "2026-11-16T21:05:02+07:00",
    "hasil": [
      { "id": "…", "jenis": "absensi", "hasil": "diterima", "data": { "absensi_id": "…", "status": "perlu_tinjauan", "waktu_masuk": "…", "waktu_pulang": null } },
      { "id": "…", "jenis": "pencatatan", "hasil": "diterima", "data": { "id": "…", "versi": 1, "status_data": "aktif", "…": "…" } },
      { "id": "…", "jenis": "pencatatan", "hasil": "konflik", "kode": "RUMAH_SUDAH_DICATAT", "pesan": "Rumah A-01 sudah dicatat oleh petugas P002. …", "data": { "status_data": "konflik", "…": "…" } },
      { "id": "…", "jenis": "pencatatan", "hasil": "ditolak", "kode": "QR_DICABUT", "pesan": "…" }
    ]
  }
}
```

| `hasil` | Arti | Tindakan aplikasi |
|---------|------|-------------------|
| `diterima` | Disimpan/diperbarui | Hapus dari outbox |
| `duplikat` | Sudah pernah diterima (versi sama/lebih baru) | Hapus dari outbox |
| `konflik` | Disimpan sebagai konflik, menunggu keputusan Admin | Hapus dari outbox, tampilkan tanda konflik |
| `ditolak` | Melanggar aturan; **jangan kirim ulang** | Hapus dari outbox, tampilkan `pesan` ke petugas |
| `tunda` | Gangguan sementara (`JAM_SERVER_BELUM_SINKRON`, `KESALAHAN_SERVER`) | **Kirim ulang** nanti |

Kode `ditolak` yang umum: `VALIDASI_GAGAL`, `TUGAS_TIDAK_VALID`, `TUGAS_TERKUNCI`, `TUGAS_DIBATALKAN`, `PERIODE_DITUTUP`, `ABSEN_MASUK_DIPERLUKAN`, `RUMAH_TIDAK_DITEMUKAN`, `RUMAH_TIDAK_AKTIF`, `QR_TIDAK_VALID`, `QR_DICABUT`, `TAGIHAN_TIDAK_SESUAI`, `PENCATATAN_DIBATALKAN`, `PERUBAHAN_TIDAK_DIIZINKAN`, `SUDAH_ABSEN_MASUK`, `BELUM_ABSEN_MASUK`, `DI_LUAR_JADWAL`, `JADWAL_DIBATALKAN`.

Batch **tidak** all-or-nothing: setiap item diproses dalam transaksinya sendiri.

### 6.2 Pull — `GET /api/v1/mobile/sync/pull?cursor=<cursor terakhir>`

Tanpa `cursor`, server mengirim snapshot penuh. Dengan `cursor`, hanya baris yang berubah sejak cursor.

```json
{
  "data": {
    "cursor": "2026-11-16T14:04:02.123456Z",
    "snapshot_penuh": false,
    "waktu_server": "2026-11-16T21:05:02+07:00",
    "epoch_ms": 1794841502123,
    "pengaturan": { "rt_nama": "RT 05 / RW 02", "versi_minimum": "1.0.0", "prefix_qr": "JRT1:" },
    "zona": [ { "id": "…", "nama": "Blok A", "urutan": 1, "dihapus": false } ],
    "rumah": [ { "id": "…", "kode_rumah": "A-01", "nominal_default": 2000, "status_hunian": "dihuni", "dihapus": false, "…": "…" } ],
    "qr": [ { "id": "…", "rumah_id": "…", "isi_qr": "JRT1:…", "dihapus": false } ],
    "periode": [ ], "jadwal": [ ], "tugas": [ ], "absensi": [ ],
    "pencatatan": [
      { "id": "…", "milik_saya": true, "nominal_diterima": 2000, "status_data": "aktif", "…": "…" },
      { "id": "…", "milik_saya": false, "periode_id": "…", "rumah_id": "…", "status_data": "aktif" }
    ]
  }
}
```

- **Tombstone:** baris dengan `"dihapus": true` harus dihapus dari HP. Ini berlaku untuk rumah yang dihapus atau `tidak_aktif`, QR yang dicabut (tanpa token), dan zona yang dihapus.
- Cursor baru = waktu mulai request − 60 detik (jeda aman). Baris yang sama bisa terkirim lagi, jadi aplikasi wajib melakukan **upsert**.
- Jadwal, tugas, absensi, dan pencatatan hanya untuk periode yang berakhir dalam 35 hari terakhir.
- Pencatatan petugas lain dikirim sebagai penanda "rumah sudah dicatat" beserta `petugas_kode`/`petugas_nama` pencatatnya, tanpa nominal (K-36). Nominal antaranggota regu tersedia lewat `/tugas/{id}/regu`.
- Data pribadi yang tidak diperlukan petugas (mis. nomor HP warga) tidak dikirim (A-07).
