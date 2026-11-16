# 00 — Keputusan dan Asumsi Proyek

Dokumen ini adalah **sumber acuan tunggal** untuk semua keputusan dan asumsi proyek Jimpitan RT.
Setiap dokumen lain merujuk ke kode di sini, misalnya `K-05` atau `A-03`.

- **K = Keputusan**: sudah ditetapkan oleh pemilik proyek atau disepakati. Mengubahnya memerlukan persetujuan.
- **A = Asumsi**: diusulkan tim teknis karena belum ada keputusan eksplisit. Boleh dikoreksi sebelum tahap coding.
- **T = Pertanyaan terbuka**: perlu dijawab sebelum fitur terkait dikerjakan.

Jika ada perubahan, perbarui dokumen ini terlebih dahulu, lalu sesuaikan dokumen lain.

---

## 1. Keputusan (K)

### Cakupan dan pengguna

| Kode | Keputusan |
|------|-----------|
| K-01 | Aplikasi melayani **satu RT saja**. Tidak ada multi-tenant atau multi-RT pada tahap ini. Struktur kode dan database tetap modular agar bisa dikembangkan. |
| K-02 | Ada dua peran: **Super Admin** dan **Petugas**. |
| K-03 | Super Admin boleh lebih dari satu akun. Semua Super Admin memiliki **hak akses yang sama** pada tahap pertama. |
| K-04 | **Web Admin hanya untuk Super Admin.** Akun petugas ditolak saat login ke Web Admin. |
| K-05 | **Aplikasi Android hanya untuk Petugas.** Akun Super Admin ditolak saat login ke Android. |
| K-06 | Petugas memiliki akun sendiri dan hanya dapat mengakses fitur petugas. |
| K-07 | Fitur warga dan transparansi publik **tidak termasuk** tahap pertama. |
| K-08 | Integrasi QRIS atau pembayaran otomatis **tidak termasuk** tahap awal. |

### Jimpitan

| Kode | Keputusan |
|------|-----------|
| K-10 | Jimpitan diambil **satu kali setiap minggu** (satu periode = satu minggu). |
| K-11 | Setiap rumah memiliki **nominal default** yang diatur Admin. Nominal boleh berbeda antar rumah. |
| K-12 | Petugas dapat mengisi **nominal aktual** yang diterima saat pencatatan, termasuk bila berbeda dari nominal default. |
| K-13 | Status pencatatan: **terkumpul**, **sebagian**, **belum bayar**, dan **tidak ada penghuni**. |
| K-14 | Hasil pencatatan petugas **wajib diverifikasi Admin** sebelum masuk ke kas RT. |

### Kas

| Kode | Keputusan |
|------|-----------|
| K-20 | Transaksi kas yang sudah diverifikasi **tidak boleh dihapus langsung**. Koreksi dilakukan dengan transaksi pembalik (lihat A-30). |

### Absensi dan QR

| Kode | Keputusan |
|------|-----------|
| K-30 | Absensi mencatat waktu **masuk** dan **pulang** menggunakan **waktu server**, bukan waktu HP. |
| K-31 | QR setiap rumah memiliki **token unik yang tidak mudah ditebak**. |
| K-32 | Absensi **boleh dilakukan saat offline** (jawaban T-01). Mekanismenya mengikuti A-41. |
| K-34 | **Regu** = semua petugas yang dijadwalkan pada **periode + tanggal + zona yang sama** (mis. Sabtu, Blok A, 5 petugas). Setiap petugas tetap memakai **akun sendiri** agar tercatat rumah mana ditarik siapa. Jadwal tanpa zona membentuk regu "Tanpa zona" per tanggal. |
| K-35 | **Setoran ke bendahara digabung per regu**: tugas-tugas yang sudah diserahkan dalam satu regu disetujui sekaligus dengan **satu total uang** yang dihitung bendahara dan menghasilkan **satu kas masuk**. Rincian per petugas tetap tersimpan; selisih dicatat per setoran regu. Verifikasi per petugas tetap tersedia (mis. untuk menolak satu petugas). |
| K-36 | Di HP petugas dan Web Admin tersedia **ringkasan regu**: anggota & total masing-masing, rumah sudah/belum ditarik beserta pencatatnya, dan **total uang regu**, agar regu bisa mencocokkan uang sebelum disetor. Di dalam regu, nominal antaranggota boleh terlihat (merevisi A-96 untuk lingkup regu). Hari penarikan tetap seperti semula (pengguna: "hari tidak usah diubah dulu"). |
| K-37 | **Denda Rp10.000 untuk petugas yang tidak hadir** pada jadwalnya (permintaan pemilik proyek). Nominal dapat diubah di Pengaturan (`denda.tidak_hadir`, 0 = nonaktif). Pembayaran denda dicatat sebagai kas masuk kategori "Denda petugas" di **buku Kas Denda** (K-38). |
| K-38 | **Uang denda dicatat terpisah** dari kas RT: setiap transaksi kas punya `buku` (`kas_rt` / `denda`). Saldo, nomor (KM/KK untuk kas RT, **DM/DK** untuk kas denda), laporan, dan dashboard dihitung per buku. Pengeluaran dari uang denda dicatat di buku denda; pembalikan selalu di buku yang sama. |
| K-39 | **HP setiap petugas menampilkan rekap absensi & tunggakan denda miliknya**: jumlah jadwal, hadir, tidak hadir, % kehadiran, riwayat per jadwal (dengan denda bila ada), dan total denda belum dibayar. |
| K-33 | Aplikasi **tidak memakai GPS/lokasi** sama sekali (jawaban T-02): tidak ada pencatatan koordinat, geofence, maupun izin lokasi Android. |

### Teknologi

| Kode | Keputusan |
|------|-----------|
| K-40 | Backend memakai **Laravel** sebagai REST API. |
| K-41 | Web Admin memakai **React + TypeScript**. |
| K-42 | Aplikasi Android memakai **Flutter**. |
| K-43 | Database server memakai **PostgreSQL**. |
| K-44 | Penyimpanan offline Android memakai **SQLite**. |
| K-45 | Aplikasi Android dirancang **offline-first**. |
| K-46 | Server produksi berjalan di **Linux pada STB Home Server**. |
| K-47 | Repository berbentuk **monorepo** dan saat ini belum terhubung ke GitHub. |

---

## 2. Asumsi (A)

### Umum

| Kode | Asumsi | Alasan |
|------|--------|--------|
| A-01 | Zona waktu bisnis adalah **Asia/Jakarta (WIB)**. Database menyimpan waktu sebagai `TIMESTAMPTZ` (UTC). | Konsistensi laporan; WIB hanya untuk tampilan. |
| A-02 | Semua uang disimpan sebagai **bilangan bulat rupiah (`BIGINT`)**, tanpa desimal. | Menghindari kesalahan pembulatan float. |
| A-03 | Primary key tabel utama memakai **UUID**. | Android dapat membuat ID saat offline tanpa bentrok. |
| A-04 | Data master penting memakai **soft delete** (`deleted_at`). | Riwayat dan laporan lama tetap utuh. |
| A-05 | Bahasa antarmuka adalah **Bahasa Indonesia**. Nama tabel dan kolom memakai Bahasa Indonesia `snake_case`. Kode (class/method) boleh berbahasa Inggris mengikuti konvensi framework. | Kemudahan bagi pengurus RT dan pengembang lokal. |
| A-06 | Rumah dapat dikelompokkan dalam **zona** (blok/gang) yang bersifat opsional. | Memudahkan pembagian tugas dan laporan. |
| A-07 | Tidak menyimpan NIK, nomor KK, atau foto KTP warga. Data rumah cukup berisi alamat, nama kepala keluarga, dan nomor HP (opsional). | Prinsip minimisasi data (UU PDP No. 27/2022). |

### Periode dan jadwal

| Kode | Asumsi |
|------|--------|
| A-10 | Satu periode berjalan **Senin 00:00 sampai Minggu 23:59 WIB**, dengan kode format ISO week, misalnya `2026-W47`. |
| A-11 | Periode dibuat otomatis oleh scheduler setiap Senin. Admin juga dapat membuatnya manual. |
| A-12 | Status periode: `dibuka` → `ditutup`. Periode hanya dapat ditutup jika semua tugas pada periode tersebut sudah `diverifikasi` atau dibatalkan. Pencatatan baru ditolak setelah periode ditutup. |
| A-13 | Admin membuat **jadwal petugas** per tanggal dalam suatu periode. Satu periode dapat memiliki beberapa petugas. Zona pada jadwal bersifat opsional. |
| A-14 | Setiap jadwal menghasilkan tepat satu **tugas petugas** sebagai wadah pencatatan, absensi, dan verifikasi. |
| A-15 | Petugas hanya dapat mencatat jimpitan jika memiliki jadwal pada periode berjalan. Jika rumah berada di luar zona jadwalnya, aplikasi memberi peringatan tetapi pencatatan tetap boleh. |

### Pencatatan jimpitan

| Kode | Asumsi |
|------|--------|
| A-20 | Saat pencatatan dibuat, `nominal_tagihan` diisi dari **snapshot** `nominal_default` rumah. Jika Admin mengubah nominal default kemudian, catatan lama tidak berubah. |
| A-21 | Status ditentukan dari nominal: **terkumpul** jika diterima ≥ tagihan; **sebagian** jika 0 < diterima < tagihan; **belum bayar** dan **tidak ada penghuni** wajib bernilai 0. Aplikasi mengusulkan status otomatis, petugas memilih antara `belum_bayar` dan `tidak_ada_penghuni`. |
| A-22 | Kelebihan bayar (diterima > tagihan) tetap berstatus `terkumpul`, wajib diberi catatan, dan ditandai di laporan. |
| A-23 | **Catatan wajib diisi** jika nominal diterima berbeda dari tagihan, atau jika pencatatan dilakukan tanpa scan QR (input manual). Pengecualian: status `belum_bayar` / `tidak_ada_penghuni` via scan QR tidak wajib catatan karena alasannya sudah jelas dari status. |
| A-24 | Satu rumah hanya boleh memiliki **satu pencatatan aktif per periode**. Pencatatan kedua (misalnya dari petugas lain yang offline) disimpan dengan status data `konflik` untuk diselesaikan Admin. |
| A-25 | Kekurangan bayar **tidak otomatis ditagihkan** ke minggu berikutnya. Laporan tunggakan menampilkan akumulasi kekurangan per rumah. Mekanisme pelunasan tunggakan masuk tahap berikutnya (lihat T-03). |
| A-26 | Rumah yang tidak tercatat sampai periode ditutup ditampilkan sebagai **"tidak didatangi"** di laporan. Sistem tidak membuat catatan otomatis untuk rumah tersebut. |
| A-27 | Petugas dapat mengubah pencatatannya sendiri selama tugas berstatus `berlangsung` atau `ditolak`. Setelah tugas `diserahkan`, pencatatan terkunci dan hanya Admin yang dapat membatalkan atau mengoreksinya, dengan alasan dan audit log. |
| A-28 | Rumah berstatus master `tidak_aktif` tidak muncul di daftar tagihan. Rumah berstatus `kosong` tetap muncul agar petugas dapat mencatat `tidak_ada_penghuni`. |

### Verifikasi dan kas

| Kode | Asumsi |
|------|--------|
| A-30 | Koreksi transaksi kas yang sudah diverifikasi dilakukan dengan **transaksi pembalik**: jenis berlawanan, nominal sama, dan merujuk transaksi asal. Transaksi asal tetap tersimpan. |
| A-31 | Alur tugas: `berlangsung` → (petugas menyerahkan) `diserahkan` → (Admin) `diverifikasi` atau `ditolak`. Tugas yang ditolak kembali ke petugas untuk direvisi, lalu diserahkan ulang. |
| A-32 | Saat verifikasi, Admin mengisi **uang yang benar-benar diterima**. Nominal kas masuk adalah uang yang diterima Admin. Selisih terhadap total tercatat disimpan di riwayat verifikasi dan wajib diberi catatan bila tidak nol. |
| A-33 | Verifikasi yang disetujui otomatis membuat **satu transaksi kas masuk** kategori *Jimpitan* dengan status `diverifikasi`. |
| A-34 | Transaksi kas manual (misalnya kas keluar atau sumbangan) dibuat sebagai `draft`, lalu diverifikasi. Pada tahap pertama, Admin yang sama boleh memverifikasi transaksinya sendiri, dan tindakan ini tercatat di audit log. Pemisahan pembuat dan pemeriksa (*maker-checker*) dapat diaktifkan di tahap berikutnya. |
| A-35 | Transaksi `draft` boleh diubah atau dibatalkan. Transaksi `diverifikasi` tidak bisa diubah atau dihapus, dan aturan ini juga ditegakkan oleh trigger database. |
| A-36 | Saldo kas = Σ kas masuk terverifikasi − Σ kas keluar terverifikasi. Saldo tidak disimpan sebagai kolom agar tidak bisa dimanipulasi. |
| A-37 | Kas keluar mendukung lampiran bukti (foto nota) yang bersifat opsional. |

### Absensi

| Kode | Asumsi |
|------|--------|
| A-40 | Jika ada koneksi, absensi langsung dikirim dan waktu resmi = waktu server saat request diterima (K-30). |
| A-41 | **Absensi offline (K-32):** jika tidak ada sinyal, aplikasi menyimpan absensi tertunda berisi waktu HP dan selisih waktu (*offset*) terhadap server dari sinkronisasi terakhir. Saat dikirim, server mengisi waktu estimasi, menandai `sumber = offline`, dan memberi status `perlu_tinjauan` agar dikonfirmasi Admin.  |
| A-42 | *(Dihapus — GPS tidak dipakai, lihat K-33.)* |
| A-43 | Aplikasi mewajibkan absen masuk (online atau tertunda) sebelum petugas dapat mencatat jimpitan pada tugas tersebut. |

### QR

| Kode | Asumsi |
|------|--------|
| A-50 | Token QR adalah string acak **32 byte** (base64url, sekitar 43 karakter) dari CSPRNG. Isi QR berformat `JRT1:<token>`. |
| A-51 | Setiap rumah memiliki **maksimal satu QR aktif**. QR dapat dicabut dan diganti (misalnya stiker rusak atau disalin orang lain); QR lama langsung tidak berlaku. |
| A-52 | Token QR disimpan apa adanya (bukan hash) karena perlu dicetak ulang dan diunduh ke HP petugas untuk scan offline. QR **bukan bukti pembayaran**, hanya bukti kehadiran petugas di rumah tersebut. |

### Akun dan perangkat

| Kode | Asumsi |
|------|--------|
| A-60 | Petugas login dengan **username + password**. Akun dibuat Admin dan petugas **wajib mengganti password** saat login pertama. |
| A-61 | Token Android berlaku **30 hari**. Admin dapat mencabut token per perangkat (misalnya HP hilang). |
| A-62 | Web Admin memakai autentikasi **cookie sesi Sanctum (SPA)** dan disajikan dari domain yang sama dengan API. |
| A-63 | Satu akun petugas boleh aktif di **satu perangkat** sekaligus. Login di perangkat baru mencabut token perangkat lama setelah konfirmasi. |
| A-64 | Database SQLite di Android dienkripsi (SQLCipher) dan token disimpan di secure storage. |

### Infrastruktur

| Kode | Asumsi |
|------|--------|
| A-70 | STB menjalankan Armbian/Debian **arm64** dengan RAM ≥ 2 GB. Jika STB berarsitektur armv7 (32-bit), rencana deploy perlu ditinjau. |
| A-71 | Akses dari internet melalui **Cloudflare Tunnel** (tanpa membuka port router, HTTPS otomatis). Alternatif: Tailscale untuk akses admin. |
| A-72 | Data PostgreSQL disimpan di **SSD/HDD eksternal USB**, bukan di eMMC/kartu SD bawaan STB. |
| A-73 | Backup harian `pg_dump` terenkripsi, disalin ke luar STB (cloud storage) dengan retensi 7 harian dan 4 mingguan. |
| A-74 | Jam server disinkronkan dengan NTP (chrony). STB umumnya tidak punya baterai RTC, padahal K-30 bergantung pada jam server yang akurat. |

### Teknis Tahap 1 (backend fondasi)

| Kode | Asumsi |
|------|--------|
| A-80 | Kebijakan password: minimal **8 karakter, mengandung huruf dan angka**. Pengecekan "password umum/bocor" (layanan eksternal) tidak dipakai agar server tidak bergantung pada internet. |
| A-81 | Ganti password oleh pemilik akun mencabut semua sesi/token **lain**; sesi yang sedang dipakai tetap berlaku. Reset password oleh Admin mencabut **semua** akses. |
| A-82 | Kode petugas dibuat otomatis berurutan (`P001`, `P002`, …) jika tidak diisi Admin. |
| A-83 | Zona tidak dapat dihapus selama masih dipakai rumah. Rumah yang dihapus atau dijadikan `tidak_aktif` otomatis dicabut QR aktifnya. |
| A-84 | Kode rumah disimpan huruf besar (`a-01` → `A-01`); username dan email disimpan huruf kecil. Kode rumah bekas rumah yang dihapus boleh dipakai lagi. |
| A-85 | Pengaturan yang dapat diubah Admin dibatasi daftar putih: `rt.nama`, `rt.alamat`, `jimpitan.nominal_default`, `mobile.versi_minimum`. Zona waktu dan hari mulai periode mengikuti A-01/A-10 (konfigurasi server, bukan pengaturan). |
| A-86 | Impor rumah dari CSV (WA-03) dan cetak label QR PDF (WA-08) dipindahkan ke **Tahap 3** bersama Web Admin. |

### Teknis Tahap 2 (backend operasional)

| Kode | Asumsi |
|------|--------|
| A-87 | `nominal_tagihan` dari HP diterima jika sama dengan nominal default rumah saat ini, **atau** nominal yang berlaku sejak awal periode (Admin mengubahnya saat petugas offline). Selain itu ditolak `TAGIHAN_TIDAK_SESUAI` dan petugas diminta sinkron lalu mencatat ulang. |
| A-88 | Absensi (online maupun offline) hanya diterima pada **tanggal tugas atau sehari sesudahnya** (tugas malam melewati tengah malam). |
| A-89 | Status absensi dihitung dari data: `perlu_tinjauan` jika ada bagian offline yang belum ditinjau Admin; `selesai` jika sudah pulang; selain itu `masuk`. Status `dikonfirmasi` dari draf skema dihapus; Admin yang meninjau tercatat di `ditinjau_oleh/at`. Absen pulang offline setelah ditinjau membuat absensi perlu ditinjau lagi. |
| A-90 | Penyerahan tugas mensyaratkan: (1) sudah absen pulang, (2) jumlah pencatatan di HP sama dengan di server, (3) catatan wajib bila uang diserahkan ≠ total tercatat. Pencatatan `konflik` tidak dihitung ke total. |
| A-91 | Jadwal tidak dihapus, melainkan **dibatalkan**, dan hanya bila belum ada absensi/pencatatan. Tugasnya ikut berstatus `dibatalkan`. Jadwal yang sudah berjalan tidak dapat diubah. |
| A-92 | Pull memakai cursor `updated_at` dengan jeda aman 60 detik (aplikasi wajib upsert). Jadwal/tugas/absensi/pencatatan dikirim untuk periode yang berakhir dalam 35 hari terakhir. |
| A-93 | Hasil push `tunda` untuk gangguan sementara (jam server belum sinkron, galat server); aplikasi mengirim ulang. Hasil `ditolak` bersifat final. |
| A-94 | Admin dapat membatalkan pencatatan atau menyelesaikan konflik selama periode dibuka **dan** tugas belum diverifikasi. Setelah diverifikasi, koreksi melalui kas pembalik (Tahap 5). |
| A-95 | Periode hanya dapat ditutup jika semua tugas `diverifikasi`/`dibatalkan` **dan** tidak ada pencatatan `konflik`. |
| A-96 | Pencatatan petugas lain dikirim ke HP hanya sebagai penanda "rumah sudah dicatat" (tanpa nominal), agar petugas mendapat peringatan sebelum mencatat ganda. |
| A-97 | Scheduler `jimpitan:buat-periode` berjalan setiap hari pukul 00:05 WIB dan membuat periode minggu ini serta minggu depan bila belum ada. |

### Teknis Tahap 5 (verifikasi, kas, laporan)

| Kode | Asumsi |
|------|--------|
| A-98 | Label QR dan laporan **dicetak dari Web Admin** (tampilan cetak browser → "Simpan sebagai PDF"). Backend menyediakan data JSON (`/qr/label`, `/laporan/*`) sehingga server STB tidak perlu pustaka PDF yang berat. |
| A-99 | Ekspor laporan berformat **CSV** (`?format=csv`) dengan pemisah titik koma dan BOM UTF-8 agar langsung rapi di Excel berbahasa Indonesia. Teks yang diawali `= + - @` diberi tanda kutip untuk mencegah formula injection. |
| A-100 | Saat verifikasi, total tercatat **dihitung ulang** dari pencatatan aktif terkini. Persetujuan ditolak jika masih ada pencatatan konflik pada tugas. Jika uang diterima = 0, tugas tetap diverifikasi tanpa membuat transaksi kas. Kas jimpitan bertanggal hari verifikasi. |
| A-101 | Nomor kas berurutan per jenis per tahun (`KM-2026-000001`, `KK-2026-000001`). Draft boleh diubah, dibatalkan, atau dihapus. Transaksi pembalik tidak dapat dibalik lagi, dan satu transaksi hanya bisa dibalik sekali. Lampiran (JPG/PNG/PDF ≤ 5 MB) disimpan privat dan hanya bisa diunduh lewat API. |
| A-102 | Impor rumah CSV bersifat **semua-atau-tidak**: bila ada baris galat, tidak ada yang disimpan. Kode rumah yang sudah ada dilewati, zona dibuat otomatis berdasarkan nama, nominal kosong memakai nominal default pengaturan, maksimal 2.000 baris. |

### Teknis Tahap 3–4 (Web Admin & Android)

| Kode | Asumsi / keterbatasan yang diketahui |
|------|--------------------------------------|
| A-103 | QR yang dicabut dikirim ke HP **tanpa token** (keamanan). HP mengenali "QR sudah dicabut" hanya untuk token yang pernah tersimpan; token lain tampil sebagai "QR tidak dikenal". |
| A-104 | Selisih jam HP terhadap server dibatasi ±24 jam untuk absensi offline; di luar itu absensi offline ditolak dan petugas diminta memperbaiki jam HP. |
| A-105 | Bila edit pencatatan yang sudah ada di server ditolak, aplikasi melakukan pull snapshot penuh untuk memulihkan data server (tidak ada endpoint ambil-satu). |
| A-106 | APK dibuat oleh CI GitHub Actions (container pengembangan tidak punya Android SDK). Kamera, WorkManager, secure storage, dan SQLCipher di APK **belum diuji di HP sungguhan**. Belum ada PIN/biometrik aplikasi dan ikon khusus. |
| A-107 | Web Admin mencetak label QR & laporan lewat dialog cetak browser (A-98); dialog cetak/PDF sungguhan belum diuji otomatis, hanya emulasi media print. |

### Fitur regu

| Kode | Asumsi |
|------|--------|
| A-108 | "Realtime" diwujudkan dengan **pembaruan berkala**: layar regu di HP ±15 detik dan halaman Pantau Web Admin ±10 detik, ditambah aplikasi **langsung mengirim pencatatan setelah disimpan** bila ada sinyal. Tidak memakai WebSocket agar server STB tetap ringan. |
| A-109 | Status regu: `berlangsung` → `siap_disetor` (semua anggota sudah menyerahkan) → `sudah_disetor` (semua anggota diverifikasi). Anggota yang sudah siap boleh disetor lebih dulu; sisanya menyusul dalam setoran berikutnya. |
| A-110 | Rumah dalam ringkasan regu = rumah aktif di zona regu ditambah rumah lain yang kebetulan dicatat anggota regu. Total uang regu = pencatatan aktif milik anggota regu. |

### Denda

| Kode | Asumsi |
|------|--------|
| A-111 | **Tidak hadir** = jadwal berstatus terjadwal (tugas tidak dibatalkan) tanpa absen masuk sama sekali (online maupun offline). Denda diterbitkan otomatis setiap hari 00:15 WIB setelah batas absensi lewat (hari tugas + 1, A-88), jadi terbit mulai H+2. Admin juga bisa memprosesnya manual. Satu jadwal maksimal satu denda. |
| A-112 | Petugas yang **izin** sebaiknya dibatalkan jadwalnya sebelum hari tugas (tidak didenda). Denda yang sudah terbit dapat **dibebaskan** Admin dengan alasan wajib (mis. sakit). Denda yang sudah lunas tidak bisa dibebaskan; koreksi melalui transaksi kas pembalik. |
| A-113 | Denda **tidak berlaku mundur**: hanya jadwal mulai tanggal `denda.berlaku_mulai` (diisi otomatis tanggal fitur dipasang, dapat diubah di Pengaturan). Nominal denda mengikuti pengaturan saat denda diterbitkan. |

---

## 3. Di luar cakupan tahap pertama

- Akun dan aplikasi warga, termasuk halaman transparansi kas publik (K-07).
- Pembayaran QRIS atau transfer otomatis (K-08).
- Multi-RT/RW (K-01).
- Hak akses bertingkat antar Admin, seperti bendahara atau sekretaris (K-03).
- Aplikasi iOS.
- Notifikasi WhatsApp/SMS.
- Iuran lain selain jimpitan (misalnya iuran sampah atau keamanan bulanan). Iuran tersebut dapat dicatat sebagai kas manual.

---

## 4. Pertanyaan terbuka (T)

| Kode | Pertanyaan | Berdampak pada |
|------|------------|----------------|
| ~~T-01~~ | ✅ Terjawab: absensi boleh offline → K-32. | — |
| ~~T-02~~ | ✅ Terjawab: GPS tidak dipakai → K-33. | — |
| T-03 | Bagaimana pelunasan tunggakan minggu lalu dicatat? Apakah boleh dibayar di minggu berikutnya sebagai item terpisah? | Skema pencatatan (tahap 2) |
| T-04 | Format laporan apa yang dibutuhkan? *Sementara dijawab A-98/A-99 (cetak/PDF dari browser + CSV). Jika ada format baku RT/RW, laporan dapat disesuaikan.* | Modul laporan |
| T-05 | Apa merek/tipe STB dan spesifikasinya (CPU, RAM, storage)? | Rencana deploy |
| T-06 | Apakah sudah memiliki domain sendiri (untuk Cloudflare Tunnel)? | Infrastruktur |
| T-07 | Berapa perkiraan jumlah rumah dan jumlah petugas? | Uji kapasitas, desain UI daftar |
