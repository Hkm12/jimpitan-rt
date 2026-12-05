# NEXTARA PWA Petugas

Aplikasi web petugas jimpitan yang dapat dipasang di iPhone & Android tanpa
toko aplikasi. Memakai API mobile yang sama dengan aplikasi Android
(`/api/v1/mobile/*`): login Sanctum + `X-Device-Id`, sinkronisasi pull/push,
pencatatan offline lewat outbox IndexedDB, scan QR kamera, status lunas
bulanan, absensi online, dan rekap/penyerahan tugas.

Struktur menu **sama persis dengan aplikasi Android**: navigasi bawah 4 tab
(Beranda · Rumah · Riwayat · Rekap), tombol besar "Scan QR Rumah" di Beranda,
indikator sinkron selalu terlihat di AppBar, dan menu ⋮ berisi "Rekap Saya
(absensi & denda)", "Status sinkronisasi", "Ganti password", dan "Keluar".
Layar Rekap Saya (`GET /mobile/rekap-saya` + `GET /mobile/denda`) dan Regu
Saya (`GET /mobile/tugas/{id}/regu`) bersifat online-first.

Panduan pemasangan & keterbatasan untuk petugas/admin: lihat
[`PANDUAN-PWA.md`](../../PANDUAN-PWA.md) di root repo.

```bash
npm install --legacy-peer-deps
npm run dev    # port 5174, proxy /api ke backend (VITE_BACKEND_URL)
npm test       # Vitest (logika murni)
npm run build  # typecheck + build produksi ke dist/
```
