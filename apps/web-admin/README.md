# Web Admin — Jimpitan RT

Antarmuka web khusus **Super Admin** (K-04) untuk mengelola jimpitan mingguan dan kas RT.
Dibangun dengan Vite + React + TypeScript, memakai API Laravel di `apps/backend` (`/api/v1/admin/*`).

## Fitur

| Kode | Halaman | Ringkasan |
|------|---------|-----------|
| WA-01 | `/login`, `/ganti-password` | Login cookie sesi Sanctum, layar **wajib ganti password**, logout, ganti password, guard rute, penanganan 401/419 (kembali ke login + pesan "sesi berakhir") |
| WA-02 | `/` | Saldo & kas bulan ini (kas RT), kartu **saldo Kas Denda** (tautan ke `/kas?buku=denda`), progres periode berjalan per status, kartu "perlu tindakan" bertaut (termasuk denda belum dibayar), grafik tren 8 periode |
| WA-03 | `/rumah`, `/rumah/impor` | Tabel rumah + cari/filter/paginasi, form tambah/ubah (alasan perubahan nominal), hapus, riwayat nominal, zona (CRUD), **impor CSV** pratinjau → konfirmasi + unduh templat |
| WA-04 | `/petugas` | CRUD, aktif/nonaktif, reset password, lihat & cabut perangkat |
| WA-05 | `/admin` | CRUD Super Admin, reset password; galat "tidak boleh diri sendiri"/"admin terakhir" ditampilkan dari server |
| WA-06 | `/jadwal` | Grid mingguan petugas × tanggal, tambah/ubah/batalkan, salin dari periode lain |
| WA-07 | `/absensi` | Daftar + filter, `perlu_tinjauan` ditonjolkan, dialog konfirmasi/koreksi waktu (input WIB) |
| WA-08 | `/qr`, `/qr/cetak` | Buat/ganti/cabut QR + riwayat, buat massal, **halaman cetak label A4** (QR dirender di browser), tandai sudah dicetak |
| WA-14 | `/pantau`, `/pantau/cetak` | **Pantau Penarikan per regu** (K-34..K-36): pilih periode & tanggal penarikan, ringkasan total tiap regu + total semua regu, kartu regu (status, **total uang regu**, progres rumah, anggota beserta absen/serah/total, daftar rumah Semua/Belum/Sudah + pencatat & nominal, tanda konflik). **Diperbarui otomatis tiap 10 detik** (berhenti saat tab tidak terlihat) dengan indikator "Diperbarui HH:mm:ss" & tombol Segarkan. **Cetak ringkasan regu** (per regu total, anggota & totalnya, rumah belum ditarik, kolom paraf/tanda tangan) |
| WA-15 | `/verifikasi?status=setoran_regu`, `/setoran-regu/:id` | **Setoran regu** (K-35): tombol **Setor regu ini** (dari kartu regu atau tab Verifikasi) → anggota `diserahkan` tercentang otomatis, yang belum siap/konflik ditampilkan beserta alasannya, total tercatat gabungan & selisih langsung, catatan wajib bila beda → satu kas masuk. Galat `TUGAS_BELUM_DISERAHKAN`/`MASIH_ADA_KONFLIK` ditempel ke baris anggota. Riwayat & detail setoran (rincian per petugas, kas) |
| WA-09 | `/jimpitan`, `/jimpitan/:id` | Daftar periode + ringkasan, buat & tutup periode, pencatatan (filter status/status_data/metode/petugas), rumah belum dicatat, batalkan pencatatan, **selesaikan konflik** |
| WA-10 | `/verifikasi`, `/verifikasi/:id` | Tugas `diserahkan`, detail (rekap, pencatatan, absensi, riwayat), setujui (uang diterima, catatan wajib bila beda) / tolak (alasan wajib), nomor kas yang terbentuk; tugas yang disetujui lewat setoran regu menampilkan "Disetor dalam setoran regu …" (selisih dicatat per setoran) |
| WA-11 | `/kas`, `/kas?buku=denda` | **Dua buku kas** (K-38): pemilih **Kas RT** (nomor KM/KK) / **Kas Denda** (DM/DK) di query string; saldo, daftar, & draft baru mengikuti buku aktif (buku tidak dapat diganti setelah draft dibuat), badge buku per baris. Buku kas + filter (sumber termasuk **Denda**), tautan ke setoran regu/tugas asal/daftar denda, saldo, draft (lampiran JPG/PNG/PDF ≤ 5 MB), ubah/verifikasi/batalkan/hapus draft, **balik** transaksi terverifikasi, unduh lampiran, kategori (kategori sistem terkunci) |
| WA-16 | `/denda` | **Denda petugas tidak hadir** (K-37, A-111..A-113): ringkasan (jumlah & total belum dibayar, total lunas), tab status + filter periode/petugas, **Tandai lunas** (tanggal bayar → kas masuk "Denda petugas", nomor kas ditampilkan), **Bebaskan** (alasan wajib), **Proses denda sekarang** (selain otomatis harian 00.15 WIB). Nominal & tanggal berlaku diatur di Pengaturan |
| WA-12 | `/laporan` | Jimpitan per periode, tunggakan, kinerja petugas (termasuk kolom denda & denda belum dibayar), buku kas per buku (Kas RT / Kas Denda; judul & CSV mengikuti), buku kas — tabel + ringkasan, **Cetak** dan **Unduh CSV** |
| WA-13 | `/pengaturan`, `/audit-log` | Pengaturan (daftar putih A-85; termasuk nominal denda `denda.tidak_hadir`, 0 = nonaktif, dan tanggal `denda.berlaku_mulai`), audit log dengan filter & tampilan data lama/baru |

Konvensi tampilan: uang integer rupiah (`Rp 2.000`), tanggal/waktu dalam WIB (`Asia/Jakarta`), galat umum dari
`error.pesan` dan galat per field dari `error.detail` ditempel ke isian form.

## Teknologi

| Aspek | Paket (versi dikunci di `package.json`) |
|-------|------|
| Build | Vite 8.3.5, `@vitejs/plugin-react` 6.1.2 |
| UI | React 19.3.1, Tailwind CSS 4.3.3 (komponen sendiri di `src/components/ui`) |
| Routing | React Router 7.18.5 (halaman dimuat malas/code splitting) |
| Data | TanStack Query 5.105.1, axios 1.21.0 |
| Form | React Hook Form 7.91.0 + Zod 4.6.7 (`@hookform/resolvers` 5.9.2) |
| Grafik / QR | Recharts 3.10.1, `qrcode` 1.5.4 |
| Kualitas | TypeScript 6.0.3 (strict), ESLint 10.14.0 + typescript-eslint 8.72.1, Vitest 4.1.12 + Testing Library |

> `.npmrc` berisi `legacy-peer-deps=true` karena npm 10.9 gagal menyusun pohon peer dependency opsional
> Vitest (`Cannot read properties of null (reading 'edgesOut')`). Peer yang dibutuhkan (`@testing-library/dom`,
> `react-is`) dicantumkan eksplisit.

## Persiapan & menjalankan dev

Prasyarat: Node.js ≥ 22, backend Laravel berjalan (lihat `apps/backend/README.md`).

```bash
cd apps/web-admin
npm ci
cp .env.example .env.local      # opsional; atur VITE_BACKEND_URL
npm run dev                     # http://localhost:5173
```

Buka **http://localhost:5173** (pakai host `localhost`, bukan `127.0.0.1`), karena `SANCTUM_STATEFUL_DOMAINS`
backend memuat `localhost:5173`. Dev server mem-proxy `/api` dan `/sanctum` ke backend sehingga cookie sesi
dan CSRF berada di domain yang sama.

### Variabel lingkungan

| Variabel | Default | Keterangan |
|----------|---------|------------|
| `VITE_BACKEND_URL` | `http://127.0.0.1:8000` | Target proxy dev server untuk `/api` & `/sanctum`. Hanya dipakai saat `npm run dev`; build produksi selalu memakai path relatif. |

### Skrip

| Perintah | Fungsi |
|----------|--------|
| `npm run dev` | Dev server port 5173 + proxy |
| `npm run build` | Typecheck (`tsc -b`) lalu build ke `dist/` |
| `npm run typecheck` | Pemeriksaan tipe saja |
| `npm run lint` | ESLint |
| `npm test` | Vitest (utilitas format, http client, form, komponen penting) |

## Alur autentikasi

1. `GET /sanctum/csrf-cookie` → cookie `XSRF-TOKEN`.
2. `POST /api/v1/admin/auth/login`; axios mengirim header `X-XSRF-TOKEN` otomatis (`withCredentials`, `withXSRFToken`).
3. Bila `wajib_ganti_password`, semua rute diarahkan ke `/ganti-password` (server juga menolak dengan 403 `WAJIB_GANTI_PASSWORD`).
4. 401 → cache dibersihkan, kembali ke `/login?ke=<halaman>` dengan pesan sesi berakhir. 419 → cookie CSRF diambil ulang dan request diulang sekali.

## Build produksi & Nginx

```bash
npm ci && npm run build      # hasil di apps/web-admin/dist
```

Sajikan `dist/` sebagai berkas statis pada **domain yang sama** dengan API (A-62). Contoh blok Nginx:

```nginx
server {
    server_name jimpitan.example.id;
    root /srv/jimpitan/apps/web-admin/dist;
    index index.html;

    # API & Sanctum ke Laravel (PHP-FPM)
    location ~ ^/(api|sanctum)/ {
        root /srv/jimpitan/apps/backend/public;
        try_files $uri /index.php?$query_string;
    }
    location = /index.php {
        root /srv/jimpitan/apps/backend/public;
        fastcgi_pass unix:/run/php/php8.3-fpm.sock;
        include fastcgi_params;
        fastcgi_param SCRIPT_FILENAME $document_root/index.php;
    }

    # Aset ber-hash boleh di-cache lama
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # SPA: semua rute lain ke index.html
    location / {
        try_files $uri /index.html;
        add_header Cache-Control "no-cache";
    }
}
```

Pastikan `SANCTUM_STATEFUL_DOMAINS` dan `SESSION_DOMAIN` backend memuat domain produksi.

## Struktur folder

```
src/
├── app/            # router, provider (QueryClient, toast), layout, guard, halaman galat
├── components/     # komponen umum (ui/: Button, Field, Modal, DataTable, DialogAksi, …)
├── features/<fitur>/
│   ├── api.ts      # panggilan API + query key
│   ├── types.ts    # tipe respons
│   ├── schemas.ts  # skema Zod form
│   ├── components/
│   └── pages/
├── hooks/          # useFilterUrl (filter di query string), useDebounce
├── lib/            # http client & pemetaan galat, format rupiah/tanggal WIB, helper form
├── types/          # tipe global (paginasi, galat)
└── test/           # setup & helper render Vitest
```

Fitur: `auth`, `dashboard`, `regu`, `denda`, `rumah`, `petugas`, `admin`, `jadwal`, `absensi`, `qr`, `jimpitan`, `verifikasi`,
`kas`, `laporan`, `pengaturan`, `audit`.

## Mencetak label QR

1. Menu **QR Rumah** → buat QR (per rumah atau **Buat QR massal**).
2. Klik **Cetak label** (default: hanya yang belum dicetak; bisa filter zona) atau centang beberapa rumah → **Cetak terpilih**.
3. Di halaman cetak klik **Cetak / Simpan PDF**. Atur kertas **A4**, skala 100 %, margin default; pilih
   "Simpan sebagai PDF" bila ingin berkas. Label tersusun 3 kolom dengan garis potong putus-putus.
4. Setelah tercetak, klik **Tandai sudah dicetak** agar label tidak muncul lagi di filter "belum dicetak".

## Pantau & setoran per regu

Regu = petugas pada periode + tanggal + zona yang sama (jadwal tanpa zona → regu "Tanpa zona").

1. Menu **Pantau Penarikan** (atau kartu "Penarikan per regu" di Dashboard). Halaman memperbarui diri tiap ±10 detik
   selama tab terlihat (A-108, tanpa WebSocket); klik **Segarkan** untuk segera memperbarui.
2. Saat regu datang menyetor, klik **Setor regu ini** pada kartunya. Hitung uang fisik, isi **Uang dihitung
   bendahara**, isi catatan bila ada selisih, lalu **Setor & catat kas**. Anggota yang belum menyerahkan dapat disetor
   menyusul (A-109). Untuk menolak satu petugas, pakai verifikasi per petugas di **Verifikasi Tugas**.
3. **Cetak ringkasan regu** membuka tampilan cetak A4 (tanpa sidebar) sebagai pegangan bendahara.

## Denda petugas tidak hadir

Petugas yang tidak absen masuk pada jadwalnya (jadwal tidak dibatalkan) dikenai denda sesuai Pengaturan. Denda terbit
otomatis mulai H+2 (setelah batas absensi H+1 lewat) atau lewat tombol **Proses denda sekarang** di menu **Denda Petugas**.
Petugas yang izin: batalkan jadwalnya sebelum hari tugas. Denda yang sudah terbit dapat **dibebaskan** (alasan wajib);
denda **lunas** otomatis menjadi kas masuk terverifikasi di **buku Kas Denda** (nomor `DM-…`, terpisah dari kas RT; pengeluaran dari uang denda dicatat sebagai draft di buku Kas Denda) dan tidak bisa dibebaskan lagi (koreksi lewat transaksi pembalik).
Denda tidak berlaku mundur: hanya jadwal mulai tanggal *Denda berlaku mulai*.

## Mencetak laporan

Menu **Laporan** → pilih jenis & periode/rentang → **Cetak** (kop memakai nama RT dari respons laporan, alamat
dari pengaturan, kolom tanda tangan muncul hanya saat cetak) atau **Unduh CSV** (pemisah `;` + BOM, rapi di Excel).

## Keterbatasan

- Halaman Pantau memuat seluruh rumah tiap regu dalam satu respons; untuk RT sangat besar (ratusan rumah per regu)
  respons berkala ±10 detik bisa terasa berat di server kecil.
- Belum ada uji E2E otomatis di repo; smoke test Playwright dijalankan manual saat pengembangan.
- `rt.alamat` di Pengaturan tidak dapat dikosongkan kembali setelah terisi: backend menyimpan `null` ke kolom
  `NOT NULL` (galat 500). Form mencegahnya dan meminta isi `-`.
- Pemilihan rumah pada form petugas (`rumah_id`) belum disediakan di UI.
- Pengaturan logo RT, hari mulai periode, dan batas waktu sesi (WA-13) belum ada di API sehingga tidak tersedia.
- Laporan "rekap per bulan" (WA-12) belum tersedia sebagai endpoint terpisah; gunakan laporan per periode/buku kas.
- Tampilan tabel di layar ponsel memakai gulir horizontal di dalam kartu.
