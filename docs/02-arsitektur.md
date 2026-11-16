# 02 — Rancangan Arsitektur Sistem

## 1. Gambaran umum

```mermaid
flowchart LR
    subgraph Klien
        WA[Web Admin<br/>React + TS<br/>browser Super Admin]
        AND[Android Petugas<br/>Flutter + SQLite]
    end

    subgraph Internet
        CF[Cloudflare Tunnel<br/>HTTPS]
    end

    subgraph STB[STB Home Server - Linux arm64]
        NG[Nginx<br/>reverse proxy + file statis]
        PHP[PHP-FPM<br/>Laravel REST API]
        SCH[Scheduler / Queue worker<br/>systemd]
        PG[(PostgreSQL)]
        FS[(Storage lampiran<br/>SSD eksternal)]
        BK[Backup harian<br/>pg_dump terenkripsi]
    end

    CLOUD[(Penyimpanan backup<br/>di luar STB)]

    WA -- HTTPS cookie sesi --> CF
    AND -- HTTPS Bearer token --> CF
    CF --> NG
    NG -- "/" --> NG
    NG -- "/api, /sanctum" --> PHP
    PHP --> PG
    PHP --> FS
    SCH --> PG
    BK --> PG
    BK --> CLOUD
```

**Prinsip utama**
1. **Backend adalah sumber kebenaran.** Semua aturan bisnis (status, verifikasi, kas) ditegakkan di server. Klien hanya membantu validasi.
2. **Satu domain** untuk Web Admin dan API (A-62): Nginx menyajikan file statis React di `/`, lalu meneruskan `/api/*` dan `/sanctum/*` ke Laravel. Dengan begitu cookie sesi dan CSRF bekerja tanpa konfigurasi CORS yang rumit.
3. **Android offline-first** (K-45): UI selalu membaca dari SQLite lokal, sedangkan jaringan hanya dipakai untuk sinkronisasi.
4. **Hemat sumber daya** (NF-02): tanpa Redis atau Elasticsearch. Cache, sesi, dan antrean memakai driver `database` PostgreSQL.

## 2. Komponen

### 2.1 Backend — Laravel REST API

| Aspek | Pilihan | Catatan |
|-------|---------|---------|
| Versi | PHP ≥ 8.3, Laravel versi stabil terbaru saat coding dimulai | Dikunci di `composer.json` |
| Autentikasi | Laravel Sanctum | Cookie sesi untuk Web Admin, token pribadi untuk Android |
| Otorisasi | Middleware peran + Policy per model | Peran dicek di server pada setiap request |
| Validasi | Form Request | Pesan error dalam Bahasa Indonesia |
| Serialisasi | API Resource | Format respons konsisten (lihat 05-api-konvensi) |
| Antrean/cache/sesi | Driver `database` | Tanpa Redis |
| Scheduler | `schedule:run` via systemd timer | Membuat periode, membersihkan token |
| PDF/Excel | Ditentukan setelah T-04 | Kandidat: dompdf, Laravel Excel / openspout |
| Pengujian | Pest/PHPUnit + database PostgreSQL uji | Fokus pada aturan bisnis |

**Struktur modular per domain** (rencana):

```
apps/backend/
├── app/
│   ├── Core/                    # Kode lintas modul
│   │   ├── Http/                # Base controller, response helper, middleware peran
│   │   ├── Support/             # Money, WaktuServer, Kode generator
│   │   └── Audit/               # Pencatat audit log
│   └── Modules/
│       ├── Auth/                # Login admin & mobile, ganti password, perangkat
│       ├── Pengguna/            # Super Admin & Petugas
│       ├── Rumah/               # Rumah, Zona, Riwayat nominal
│       ├── QrRumah/             # Generate, cabut, cetak QR
│       ├── Periode/             # Periode jimpitan mingguan
│       ├── Jadwal/              # Jadwal & tugas petugas
│       ├── Absensi/
│       ├── Jimpitan/            # Pencatatan & penyelesaian konflik
│       ├── Verifikasi/          # Verifikasi tugas → kas
│       ├── Kas/                 # Transaksi, kategori, pembalikan
│       ├── Laporan/
│       ├── Sinkronisasi/        # Endpoint pull/push Android
│       └── Pengaturan/
│           (setiap modul berisi:)
│           ├── Http/Controllers/
│           ├── Http/Requests/
│           ├── Http/Resources/
│           ├── Models/
│           ├── Actions/         # Satu use-case = satu class (mis. VerifikasiTugasAction)
│           ├── Policies/
│           └── Enums/
├── routes/
│   ├── api.php                  # Memuat routes/api/v1/*.php
│   └── api/v1/{admin,mobile}.php
├── database/migrations, seeders, factories
└── tests/{Feature,Unit}
```

Use-case penting ditulis sebagai **Action class** yang dibungkus transaksi database, misalnya `VerifikasiTugasAction` yang mengunci tugas, membuat catatan verifikasi, membuat transaksi kas, dan menulis audit log dalam satu transaksi. Controller tetap tipis.

### 2.2 Web Admin — React + TypeScript

| Aspek | Usulan |
|-------|--------|
| Build | Vite |
| Routing | React Router |
| Data server | TanStack Query |
| Form & validasi | React Hook Form + Zod |
| UI | Pustaka komponen siap pakai (kandidat: shadcn/ui + Tailwind atau Mantine), diputuskan saat setup |
| Tabel | TanStack Table |
| Grafik | Recharts |
| HTTP | Axios/fetch dengan `withCredentials` dan CSRF Sanctum |
| Tes | Vitest + Testing Library |

```
apps/web-admin/src/
├── app/            # Router, provider, layout, guard autentikasi
├── components/     # Komponen UI umum
├── features/       # Satu folder per fitur (rumah, petugas, jadwal, absensi, qr,
│   └── <fitur>/    #   jimpitan, verifikasi, kas, laporan, pengaturan, audit)
│       ├── api.ts          # Panggilan API + query keys
│       ├── types.ts        # Tipe data fitur
│       ├── schemas.ts      # Skema Zod form
│       ├── components/
│       └── pages/
├── lib/            # http client, format rupiah & tanggal WIB, util
└── types/          # Tipe global (respons API, paginasi)
```

### 2.3 Android — Flutter

| Aspek | Usulan |
|-------|--------|
| State management | Riverpod |
| SQLite | drift + SQLCipher (A-64) |
| HTTP | dio |
| Scan QR | mobile_scanner |
| Secure storage | flutter_secure_storage |
| Background sync | workmanager (sinkron periodik dan saat online) |
| Konektivitas | connectivity_plus (pemicu sinkron, bukan jaminan online) |

```
apps/mobile/lib/
├── main.dart
├── core/
│   ├── config/        # Base URL, flavor (dev/prod)
│   ├── network/       # dio client, interceptor token, penanganan 401
│   ├── database/      # Definisi drift (tabel lokal), migrasi lokal
│   ├── sync/          # SyncEngine: outbox, pull, push, offset waktu server
│   ├── security/      # Secure storage, PIN
│   └── utils/         # Format rupiah, tanggal WIB
└── features/
    ├── auth/  dashboard/  absensi/  scan_qr/  pencatatan/
    ├── rumah/  riwayat/  rekap_tugas/  sinkronisasi/
    └── <fitur>/{data/{local,remote,repository}, domain/, presentation/{screens,widgets,providers}}
```

## 3. Desain sinkronisasi offline

### 3.1 Tabel lokal Android (ringkas)

| Tabel lokal | Isi | Arah |
|-------------|-----|------|
| `rumah_lokal` | Rumah aktif + nominal default + zona | pull |
| `qr_lokal` | Token QR aktif → rumah_id | pull |
| `periode_lokal`, `jadwal_lokal`, `tugas_lokal` | Periode berjalan, jadwal & tugas milik petugas | pull |
| `pencatatan_lokal` | Pencatatan petugas + `status_sync` | push (dan pull untuk status) |
| `absensi_tertunda` | Absensi offline (A-41) | push |
| `outbox` | Antrean operasi: `entity`, `entity_id`, `operasi`, `payload`, `percobaan`, `error_terakhir` | push |
| `meta_sync` | `cursor_pull`, `offset_waktu_server`, `terakhir_sync_at` | — |

### 3.2 Aturan sinkronisasi

1. **ID dibuat di perangkat** (UUID v4/v7) untuk pencatatan dan absensi tertunda (A-03), sehingga server dapat mengenali kiriman ulang.
2. **Push idempoten**: `POST /api/v1/mobile/sync/push` menerima batch (`batch_id` + daftar item). Untuk setiap item:
   - ID belum ada → validasi → simpan → `diterima`.
   - ID sudah ada dengan `versi` sama atau lebih rendah → `duplikat`, dianggap sukses (aman dikirim ulang).
   - ID sudah ada dengan `versi` lebih tinggi dan tugas belum terkunci → perbarui → `diterima`.
   - Rumah dan periode sudah punya pencatatan aktif lain → disimpan sebagai `konflik` (A-24).
   - Melanggar aturan (periode ditutup, tugas terkunci, QR dicabut, dan sejenisnya) → `ditolak` beserta kode alasan.
   - Gangguan sementara (jam server belum sinkron, galat server) → `tunda`, dikirim ulang nanti.
3. **Pull inkremental**: `GET /api/v1/mobile/sync/pull?cursor=...` mengembalikan data yang berubah sejak cursor. Data yang dihapus atau dicabut dikirim sebagai *tombstone* (`"dihapus": true`), beserta `waktu_server` untuk menghitung offset. Cursor diberi jeda aman 60 detik (A-92), sehingga aplikasi wajib melakukan upsert. Kontrak lengkap ada di [05-api-konvensi.md §6](05-api-konvensi.md#6-kontrak-sinkronisasi).
4. **Urutan sinkron**: push dulu, lalu pull. Item outbox dihapus hanya setelah server memberi hasil final.
5. **Retry** memakai *exponential backoff* untuk kegagalan jaringan dan hasil `tunda`. Item yang `ditolak` tidak dicoba ulang dan ditampilkan ke petugas.
6. **Penyerahan tugas** hanya bisa dilakukan saat online dan setelah outbox kosong untuk tugas tersebut. Server mencocokkan `jumlah_pencatatan` dari HP dengan data di server (A-90).

```mermaid
sequenceDiagram
    participant P as Petugas
    participant App as App (SQLite)
    participant API as Laravel API
    participant DB as PostgreSQL

    P->>App: Scan QR & simpan pencatatan
    App->>App: INSERT pencatatan_lokal (id=UUID, status_sync=tertunda)<br/>INSERT outbox
    Note over App: Boleh offline
    App->>API: POST /sync/push {batch_id, items[]}
    API->>DB: BEGIN; cek id/versi/unik rumah-periode; INSERT/UPDATE; COMMIT
    API-->>App: hasil per item (diterima/duplikat/konflik/ditolak)
    App->>App: update status_sync, hapus outbox final
    App->>API: GET /sync/pull?cursor=X
    API-->>App: perubahan master + cursor baru + waktu_server
```

### 3.3 Waktu server pada absensi (K-30)

- **Online:** aplikasi memanggil `POST /mobile/absensi/masuk`, lalu server mengisi `waktu_masuk = now()`. Waktu HP hanya disimpan sebagai pembanding.
- **Offline (A-41):** aplikasi menyimpan `waktu_perangkat` dan `offset_waktu_server` terakhir. Saat terkirim, server menghitung estimasi, memberi tanda `sumber=offline` dan `status=perlu_tinjauan`, lalu Admin mengonfirmasi.
- Server menolak absensi bila jam server diragukan (NTP belum sinkron), lihat A-74 dan dokumen keamanan.

## 4. Alur verifikasi ke kas

```mermaid
sequenceDiagram
    participant Pt as Petugas (Android)
    participant Ad as Admin (Web)
    participant API as Laravel API
    participant DB as PostgreSQL

    Pt->>API: POST /mobile/tugas/{id}/serahkan {uang_diserahkan}
    API->>DB: tugas: berlangsung→diserahkan, snapshot total_tercatat, kunci pencatatan
    Ad->>API: POST /admin/tugas/{id}/verifikasi {keputusan, uang_diterima, catatan}
    API->>DB: BEGIN
    API->>DB: SELECT tugas FOR UPDATE (cegah verifikasi ganda)
    API->>DB: INSERT verifikasi_tugas
    alt disetujui
        API->>DB: INSERT kas_transaksi (masuk, Jimpitan, diverifikasi, tugas_id UNIQUE)
        API->>DB: tugas→diverifikasi
    else ditolak
        API->>DB: tugas→ditolak (pencatatan terbuka lagi untuk petugas)
    end
    API->>DB: INSERT audit_log
    API->>DB: COMMIT
```

## 5. Lingkungan dan deployment

| Lingkungan | Keterangan |
|------------|------------|
| Lokal (dev) | Laptop pengembang: PHP + PostgreSQL lokal atau Docker Compose; Vite dev server dengan proxy ke API; emulator/HP Android. |
| Produksi | STB: Nginx + PHP-FPM + PostgreSQL + systemd timer; diakses lewat Cloudflare Tunnel (A-71). |

**Pilihan instalasi di STB:**
- *Native* (paket Debian/Armbian + systemd) lebih hemat RAM dan menjadi **rekomendasi awal** untuk STB 2 GB.
- *Docker Compose* lebih mudah direproduksi, tetapi menambah beban memori dan penyimpanan.

Keputusan final diambil setelah spesifikasi STB diketahui (T-05). Detail ada di [`infra/README.md`](../infra/README.md).

**Rilis Android:** APK ditandatangani dan dibagikan langsung (sideload) ke petugas. Play Store tidak diperlukan pada tahap ini. Aplikasi memeriksa versi minimum dari endpoint `/mobile/versi` agar versi lama yang tidak kompatibel diminta update.

## 6. Pengembangan ke depan (tidak dikerjakan sekarang)

Struktur sudah disiapkan agar penambahan berikut tidak memerlukan perombakan:
- **Warga dan transparansi publik:** peran `warga` baru dan modul `Publik` read-only.
- **Multi-RT:** tambah tabel `rt` + kolom `rt_id` dan *global scope*. Karena semua akses data melalui modul dan Action, perubahan terkonsentrasi.
- **QRIS:** modul `Pembayaran` yang membuat pencatatan atau kas melalui webhook.
- **Peran admin bertingkat:** Policy sudah per model, tinggal menambah permission.
