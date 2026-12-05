# Panduan PWA Petugas NEXTARA

PWA (Progressive Web App) Petugas adalah **frontend ketiga** NEXTARA, melengkapi
Web Admin (admin) dan aplikasi Android (petugas). PWA ini dipakai petugas yang
**tidak bisa memasang aplikasi Android** — terutama petugas ber-iPhone — karena
PWA dipasang langsung dari peramban, tanpa Play Store dan tanpa Firebase App
Distribution.

- Kode: `apps/pwa-petugas/` (React + TypeScript + Vite, vite-plugin-pwa).
- API: **sama persis** dengan aplikasi Android — endpoint `/api/v1/mobile/*`
  (token Sanctum + header `X-Device-Id`, sinkronisasi pull/push, payload
  pencatatan identik). Tidak ada perubahan backend untuk PWA.
- Tema warna tetap teal seperti aplikasi lain; logo NEXTARA yang sama.
- Alamat produksi yang direncanakan: `https://app.nextaramuda.web.id`
  (satu origin; `/api` diteruskan ke backend oleh server).

## Cara memasang di HP petugas

### iPhone (Safari)

1. Buka alamat PWA di **Safari** (harus Safari, bukan Chrome iOS).
2. Ketuk tombol **Bagikan** (kotak dengan panah ke atas).
3. Pilih **Tambah ke Layar Utama** (*Add to Home Screen*).
4. Ketuk **Tambah**. Ikon NEXTARA muncul di layar utama seperti aplikasi biasa.
5. Buka dari ikon tersebut, lalu login dengan akun petugas dari Admin.

### Android (Chrome)

1. Buka alamat PWA di **Chrome**.
2. Ketuk menu **⋮** → **Pasang aplikasi** (*Install app*) — atau ketuk banner
   "Pasang NEXTARA" bila muncul.
3. Ikon NEXTARA muncul di layar utama/laci aplikasi. Buka dan login.

Setelah terpasang, aplikasi berjalan layar penuh (standalone) dan tetap bisa
dibuka saat offline dengan data terakhir yang tersinkron.

## Cara pakai singkat

- **Beranda**: jadwal tugas hari ini, absen masuk/pulang (perlu online),
  tombol sinkron dan jumlah data yang menunggu terkirim.
- **Pindai**: memindai QR rumah lewat kamera (perlu izin kamera). Ada fallback
  input **kode rumah manual** — pencatatan dari jalur ini berstatus input
  manual sehingga **catatan wajib diisi**, sama seperti aplikasi Android.
- **Rumah**: daftar rumah sesuai data terakhir, lengkap dengan badge
  **Lunas** dan tanda rumah yang sudah dicatat/ditarik petugas lain.
- **Form pencatatan**: menampilkan banner **"SUDAH LUNAS — [bulan]"** atau
  kartu progres `RpX / RpTarget`. Bila rumah sudah lunas, tombol simpan berubah
  menjadi **"Catat untuk Bulan Depan"** dan muncul dialog konfirmasi —
  pembayarannya menjadi kredit bulan berikutnya (dihitung server), bulan
  berjalan tetap lunas.
- **Riwayat**: pencatatan saya beserta statusnya (terkirim / menunggu /
  konflik / ditolak). Yang ditolak atau konflik dapat diubah lalu dikirim ulang.
- **Rekap & Serahkan**: dari kartu tugas di Beranda. Penyerahan memerlukan
  koneksi internet dan semua pencatatan sudah terkirim.
- **Akun**: ganti kata sandi dan keluar. Keluar **tidak menghapus** data yang
  belum terkirim; data itu hanya bisa dikirim setelah login lagi dengan akun
  yang sama.

## Keterbatasan (penting diketahui)

1. **Tidak ada notifikasi push di iPhone.** iOS tidak mengizinkan push untuk
   PWA seperti aplikasi Android (FCM). Petugas iPhone mengecek tugas dengan
   membuka aplikasi — jadwal terbaru tampil setelah sinkron. Notifikasi tetap
   tersedia di aplikasi Android.
2. **Antrean offline lebih lemah dari aplikasi Android.** Pencatatan offline
   disimpan di IndexedDB peramban dan dikirim otomatis saat online/kembali
   membuka aplikasi, tetapi penyimpanan peramban bisa dibersihkan sistem
   (mis. iOS membersihkan data situs yang lama tidak dibuka, atau pengguna
   menghapus data peramban). Untuk petugas Android, aplikasi native tetap
   yang utama.
3. **Absensi masuk/pulang online saja** di PWA (waktu resmi server). Bila
   offline, lakukan absensi saat sudah ada koneksi — pencatatan jimpitan
   mensyaratkan absen masuk tercatat lebih dulu.
4. **Kamera** memerlukan HTTPS dan izin kamera; di iPhone harus dari Safari
   dan dari ikon layar utama izin berlaku per pemasangan.
5. Satu akun petugas hanya aktif di **satu perangkat** (aturan server yang
   sama): login di PWA akan menawarkan mengeluarkan perangkat lain, dan
   sebaliknya.

## Catatan rilis v1

- **Online-first + outbox**: data ditampilkan dari snapshot `sync/pull`
  terakhir yang disimpan di IndexedDB; pencatatan selalu ditulis ke outbox
  lokal dulu lalu didorong lewat `sync/push` (batch maks 200, hasil per item
  diterima/duplikat/konflik/ditolak/tunda diterapkan seperti aplikasi Android).
- Pull v1 selalu **snapshot penuh** (tanpa cursor) — jendela data server
  35 hari sehingga ukurannya terbatas dan logikanya sederhana.
- Service worker hanya meng-cache **app shell** (HTML/JS/CSS/ikon).
  Data API tidak di-cache service worker agar tidak ada data basi yang
  menyamar sebagai data server; data offline sepenuhnya dikelola aplikasi
  lewat IndexedDB.
- Ukuran bundle awal ±278 kB JS (gzip ±86 kB); pemindai QR (±371 kB)
  dimuat terpisah hanya saat tab Pindai dibuka.

## Pengembangan

```bash
cd apps/pwa-petugas
npm install --legacy-peer-deps
npm run dev        # http://localhost:5174, proxy /api → VITE_BACKEND_URL (default http://127.0.0.1:8000)
npm test           # Vitest: aturan pencatatan/lunas, payload outbox, konteks tugas, format
npm run build      # tsc -b && vite build → dist/
```

Konfigurasi alamat API:

- `VITE_API_BASE_URL` — default `/api/v1` (relatif, satu origin dengan proxy
  `/api`). Isi alamat penuh bila PWA dan API beda origin.
- `VITE_BACKEND_URL` — target proxy dev saja.

Ikon PWA (192/512/maskable/apple-touch) dibuat dari logo master
`apps/web-admin/src/assets/logo-nextara.png` dan tersimpan di
`public/icons/`; buat ulang dengan skrip Python PIL bila logo berubah.
