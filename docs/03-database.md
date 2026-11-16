# 03 — Rancangan Database Awal

- **DBMS server:** PostgreSQL 16+ (K-43)
- **DBMS Android:** SQLite terenkripsi (K-44, A-64). Skema lokal dijelaskan di [02-arsitektur.md §3](02-arsitektur.md#3-desain-sinkronisasi-offline).
- **Draf DDL:** [`database/schema-draft.sql`](database/schema-draft.sql)

> **Status:** draf untuk ditinjau. Draf DDL sudah dijalankan di PostgreSQL 16 dan seluruh constraint/trigger
> utama sudah diuji (lihat §6). Pada tahap coding, skema ini akan diterjemahkan menjadi migration Laravel.

## 1. Konvensi

| Aspek | Aturan | Rujukan |
|-------|--------|---------|
| Penamaan | Bahasa Indonesia, `snake_case`; tabel bentuk tunggal/frasa, kecuali `users` mengikuti bawaan Laravel | A-05 |
| Primary key | UUID; `audit_log` memakai `BIGINT IDENTITY` | A-03 |
| Waktu | `TIMESTAMPTZ` (UTC); tanggal bisnis memakai `DATE` dalam WIB | A-01 |
| Uang | `BIGINT` rupiah, `CHECK >= 0` (atau `> 0` untuk kas) | A-02 |
| Enum | `VARCHAR + CHECK`, dipetakan ke PHP Enum di Laravel | — |
| Hapus | Soft delete (`deleted_at`) untuk data master; data keuangan tidak pernah dihapus | A-04, K-20 |
| Unik + soft delete | Partial unique index `WHERE deleted_at IS NULL` | — |
| Penyimpanan waktu | Semua nilai waktu dikonversi ke UTC sebelum disimpan (trait `SimpanWaktuUtc` di setiap model) | A-01 |

## 2. Diagram relasi (ERD)

```mermaid
erDiagram
    users ||--o| petugas : "profil"
    users ||--o{ perangkat : "memiliki"
    zona ||--o{ rumah : "mengelompokkan"
    rumah ||--o{ qr_rumah : "punya (maks 1 aktif)"
    rumah ||--o{ riwayat_nominal_rumah : "riwayat"
    periode_jimpitan ||--o{ jadwal_petugas : "berisi"
    petugas ||--o{ jadwal_petugas : "dijadwalkan"
    zona |o--o{ jadwal_petugas : "opsional"
    jadwal_petugas ||--|| tugas_petugas : "menghasilkan"
    jadwal_petugas ||--o| absensi_petugas : "absensi"
    tugas_petugas ||--o{ pencatatan_jimpitan : "berisi"
    rumah ||--o{ pencatatan_jimpitan : "dicatat"
    periode_jimpitan ||--o{ pencatatan_jimpitan : "dalam"
    qr_rumah |o--o{ pencatatan_jimpitan : "dipindai"
    tugas_petugas ||--o{ verifikasi_tugas : "riwayat verifikasi"
    tugas_petugas |o--o| kas_transaksi : "kas masuk jimpitan"
    kategori_kas ||--o{ kas_transaksi : "kategori"
    kas_transaksi |o--o| kas_transaksi : "dibalik oleh"
    perangkat ||--o{ sync_batch : "mengirim"
    users ||--o{ audit_log : "pelaku"

    rumah {
        uuid id PK
        varchar kode_rumah UK
        uuid zona_id FK
        bigint nominal_default
        varchar status_hunian
    }
    qr_rumah {
        uuid id PK
        uuid rumah_id FK
        varchar token UK
        varchar status
    }
    pencatatan_jimpitan {
        uuid id PK "dibuat perangkat"
        uuid periode_id FK
        uuid rumah_id FK
        uuid tugas_id FK
        bigint nominal_tagihan
        bigint nominal_diterima
        varchar status
        varchar status_data
        int versi
    }
    tugas_petugas {
        uuid id PK
        uuid jadwal_id FK
        varchar status
        bigint total_tercatat
        bigint uang_diserahkan
    }
    kas_transaksi {
        uuid id PK
        varchar nomor UK
        varchar jenis
        bigint nominal
        varchar sumber
        varchar status
        uuid tugas_id FK
        uuid membalik_transaksi_id FK
    }
```

## 3. Daftar tabel

### 3.1 Pengguna dan akses

| Tabel | Fungsi | Catatan penting |
|-------|--------|-----------------|
| `users` | Akun login semua peran | `peran ∈ {super_admin, petugas}`; `wajib_ganti_password` (A-60); username unik case-insensitive |
| `petugas` | Profil petugas (1:1 dengan `users` berperan petugas) | `kode_petugas` unik |
| `perangkat` | HP petugas yang terdaftar | Menghubungkan token Sanctum; `dicabut_at` untuk HP hilang (A-61, A-63) |
| *(bawaan Laravel)* `personal_access_tokens`, `sessions`, `password_reset_tokens`, `cache`, `jobs` | Token, sesi web, cache dan antrean berbasis database | Dibuat oleh migration bawaan |

### 3.2 Data master

| Tabel | Fungsi | Catatan penting |
|-------|--------|-----------------|
| `zona` | Blok/gang | Opsional (A-06) |
| `rumah` | Rumah warga | `nominal_default` per rumah (K-11); `status_hunian` (A-28); tanpa NIK/KK (A-07) |
| `riwayat_nominal_rumah` | Log perubahan nominal default | Menjelaskan perbedaan tagihan antar periode |
| `qr_rumah` | Token QR per rumah | Token acak ≥ 40 karakter (A-50); **partial unique index**: maks 1 QR `aktif` per rumah (A-51) |

### 3.3 Operasional jimpitan

| Tabel | Fungsi | Catatan penting |
|-------|--------|-----------------|
| `periode_jimpitan` | Periode mingguan | Kode ISO week, `tanggal_mulai` unik, status `dibuka/ditutup` (A-10–A-12) |
| `jadwal_petugas` | Rencana tugas petugas per tanggal | Unik `(periode, petugas, tanggal)` untuk status `terjadwal` saja, sehingga jadwal yang dibatalkan bisa dibuat ulang (A-91) |
| `tugas_petugas` | Eksekusi jadwal: wadah pencatatan, penyerahan, verifikasi | 1:1 dengan jadwal; snapshot `total_tercatat`, `uang_diserahkan` (A-31) |
| `absensi_petugas` | Absensi masuk/pulang per jadwal | Waktu resmi dari server; waktu HP sebagai pembanding; `sumber` online/offline; status `masuk`/`selesai`/`perlu_tinjauan` dihitung dari data (K-30, A-41, A-89) |
| `pencatatan_jimpitan` | Catatan per rumah per periode | Lihat §4 |
| `sync_batch` | Log batch sinkronisasi dari HP | Untuk penelusuran; idempotensi dijamin PK UUID item |
| `verifikasi_tugas` | Riwayat keputusan Admin | Bisa lebih dari satu baris per tugas (tolak lalu setujui); maks **satu** `disetujui`; `selisih` kolom terhitung |

### 3.4 Keuangan

| Tabel | Fungsi | Catatan penting |
|-------|--------|-----------------|
| `kategori_kas` | Kategori masuk/keluar | `kode_sistem` untuk kategori yang dipakai otomatis (`JIMPITAN`, `PEMBALIKAN_*`), tidak boleh dihapus |
| `kas_transaksi` | Buku kas | Lihat §5 |
| `v_saldo_kas` *(view)* | Saldo dihitung dari transaksi terverifikasi | Tidak ada kolom saldo tersimpan (A-36) |

### 3.5 Sistem

| Tabel | Fungsi | Catatan penting |
|-------|--------|-----------------|
| `pengaturan` | Key-value (`JSONB`) | Contoh kunci ada di bagian seed DDL |
| `audit_log` | Jejak semua aksi penting | **Append-only**, ditegakkan trigger yang menolak UPDATE/DELETE |

## 4. Aturan pada `pencatatan_jimpitan`

| Aturan | Ditegakkan oleh |
|--------|-----------------|
| ID dibuat perangkat (UUID) sehingga kirim ulang tidak menggandakan data | PK + logika push |
| Maks satu pencatatan `aktif` per `(periode_id, rumah_id)` (A-24) | Partial unique index `pencatatan_unik_aktif` |
| Pencatatan ganda disimpan sebagai `status_data = 'konflik'` | Logika sync (server memeriksa sebelum insert) |
| Status konsisten dengan nominal (A-21) | `CHECK pencatatan_status_nominal` |
| Catatan wajib jika input manual atau nominal ≠ tagihan; pengecualian `belum_bayar`/`tidak_ada_penghuni` via QR (A-23) | `CHECK pencatatan_catatan_wajib` |
| `qr_rumah_id` wajib jika `scan_qr`, kosong jika `manual` | `CHECK pencatatan_qr_sesuai_metode` |
| `nominal_tagihan` = snapshot `rumah.nominal_default` saat dicatat (A-20) | Logika aplikasi |
| Tidak bisa diubah petugas setelah tugas diserahkan (A-27) | Logika aplikasi (Policy + Action) |
| Tidak bisa dibuat/diubah pada periode `ditutup` (A-12) | Logika aplikasi |

**Tabel keputusan status (A-21):**

| Kondisi | Status | Catatan wajib? |
|---------|--------|----------------|
| diterima = tagihan | `terkumpul` | Tidak (jika via QR) |
| diterima > tagihan | `terkumpul` (lebih bayar, A-22) | **Ya** |
| 0 < diterima < tagihan | `sebagian` | **Ya** |
| diterima = 0, penghuni ada | `belum_bayar` | Tidak (jika via QR) |
| diterima = 0, rumah kosong | `tidak_ada_penghuni` | Tidak (jika via QR) |
| Input manual tanpa QR | (sesuai di atas) | **Ya**, selalu |

## 5. Aturan pada `kas_transaksi`

| Aturan | Ditegakkan oleh |
|--------|-----------------|
| Nominal selalu positif; arah ditentukan kolom `jenis` | `CHECK nominal > 0` |
| Satu tugas → maks satu kas masuk (mencegah verifikasi ganda) | `UNIQUE (tugas_id)` |
| `sumber = jimpitan` ⇔ `tugas_id` terisi | `CHECK` |
| `sumber = pembalikan` ⇔ `membalik_transaksi_id` terisi; satu transaksi maks dibalik sekali | `CHECK` + `UNIQUE` |
| Transaksi `diverifikasi` **tidak boleh dihapus** (K-20) | Trigger `kas_transaksi_lindungi` |
| Transaksi `diverifikasi` tidak boleh diubah nilai, tanggal, jenis, kategori, atau statusnya | Trigger `kas_transaksi_lindungi` |
| Transaksi `dibatalkan` tidak bisa dihidupkan lagi | Trigger `kas_transaksi_lindungi` |
| Saldo = Σ masuk − Σ keluar (status `diverifikasi`) | View `v_saldo_kas` |
| Nomor transaksi berurutan per tahun (`KM-YYYY-NNNNNN`, `KK-YYYY-NNNNNN`) | Logika aplikasi (dengan lock agar tidak bentrok) |

**Contoh koreksi (A-30):** kas masuk `KM-2026-000001` Rp 2.000 ternyata salah. Admin membalik transaksi tersebut, sehingga terbentuk
`KK-2026-000001` (keluar, kategori *Pembalikan (keluar)*, `membalik_transaksi_id` → transaksi asal, dengan keterangan alasan).
Kedua transaksi tetap ada dan saldo kembali benar. Jika perlu, Admin kemudian membuat transaksi baru yang benar.

## 6. Hasil uji draf skema

Draf DDL dijalankan pada PostgreSQL 16 di database sementara. Skenario yang diuji:

| # | Skenario | Hasil yang diharapkan | Hasil |
|---|----------|----------------------|-------|
| 1 | Membuat seluruh skema + seed | Berhasil | ✅ |
| 2 | QR aktif kedua untuk rumah yang sama | Ditolak | ✅ |
| 3 | Status `terkumpul` dengan nominal kurang | Ditolak | ✅ |
| 4 | Status `sebagian` tanpa catatan | Ditolak | ✅ |
| 5 | Pencatatan `terkumpul` via QR | Berhasil | ✅ |
| 6 | Pencatatan aktif kedua untuk rumah+periode yang sama | Ditolak | ✅ |
| 7 | Pencatatan kedua sebagai `konflik` | Berhasil | ✅ |
| 8 | Verifikasi disetujui + kas masuk terverifikasi | Berhasil | ✅ |
| 9 | Kas masuk kedua untuk tugas yang sama | Ditolak | ✅ |
| 10 | DELETE transaksi terverifikasi | Ditolak trigger | ✅ |
| 11 | UPDATE nominal transaksi terverifikasi | Ditolak trigger | ✅ |
| 12 | Transaksi pembalik, saldo kembali 0 | Berhasil | ✅ |
| 13 | DELETE `audit_log` | Ditolak trigger | ✅ |

Skenario ini akan dijadikan **tes otomatis** di backend pada tahap coding.

## 7. Indeks dan performa

Volume data RT kecil. Perkiraan untuk 150 rumah: sekitar 7.800 pencatatan per tahun dan beberapa ratus transaksi kas per tahun.
PostgreSQL di STB lebih dari cukup. Indeks yang disiapkan fokus pada pola query utama:
- pencatatan per tugas, per rumah+periode, dan daftar konflik;
- jadwal per petugas+tanggal;
- kas per tanggal (hanya terverifikasi);
- audit per entitas, per pengguna, dan per waktu.

## 8. Catatan untuk migration Laravel

1. Gunakan trait `HasUuids` pada model. Untuk tabel dengan ID dari perangkat (`pencatatan_jimpitan`, `absensi_petugas`), ID **tidak** di-generate server jika sudah dikirim klien.
2. Partial unique index, `CHECK`, kolom `GENERATED`, trigger, dan view dibuat via `DB::statement()` di migration.
3. Nilai enum dipetakan ke PHP `enum` di folder `Enums/` modul terkait.
4. Seeder: kategori kas sistem, pengaturan default, dan satu akun Super Admin awal (password dari variabel lingkungan, bukan hard-code).
5. Gunakan PostgreSQL juga saat menjalankan tes agar perilaku constraint sama dengan produksi.
