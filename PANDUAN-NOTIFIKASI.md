# Panduan Mengaktifkan Notifikasi Tugas (FCM, Android)

Notifikasi tugas petugas memakai Firebase Cloud Messaging (FCM). Semua kode sudah siap
(backend + aplikasi Android); yang belum ada hanyalah **proyek Firebase milik Ilham** dan
dua file kredensialnya — keduanya hanya bisa dibuat dengan akun Google Ilham.

Cara kerjanya setelah aktif:

1. Admin membuat/mengubah jadwal di Web Admin → backend mengirim push ke perangkat
   petugas yang bertugas.
2. Aplikasi petugas mendaftarkan token perangkatnya ke backend secara otomatis setelah
   login (dan setiap token berubah).
3. Notifikasi diketuk → aplikasi membuka daftar tugas (data disegarkan lebih dulu).

Bila kredensial belum dipasang, tidak ada yang rusak: backend melewati pengiriman
(hanya menulis log) dan aplikasi berjalan normal tanpa notifikasi.

---

## Langkah 1 — Buat proyek Firebase

1. Buka <https://console.firebase.google.com> dan masuk dengan akun Google Ilham.
2. **Add project** → beri nama bebas (mis. `jimpitan-rt`) → lanjutkan sampai proyek jadi.
   (Google Analytics boleh dinonaktifkan.)
3. Di halaman proyek, klik ikon **Android** untuk menambahkan aplikasi Android.
4. Isi **Android package name** persis: `id.jimpitanrt.petugas`
   (nickname bebas). Klik **Register app**.

## Langkah 2 — Pasang `google-services.json` ke aplikasi

1. Unduh file **`google-services.json`** yang ditawarkan Firebase setelah registrasi
   (bisa juga dari *Project settings → General → Your apps → google-services.json*).
2. Simpan file itu ke:

   ```text
   apps/mobile/android/app/google-services.json
   ```

   File ini sudah masuk `.gitignore` — jangan di-commit.
3. Build ulang APK seperti biasa (CI `flutter build apk --release` atau lokal).
   Plugin google-services diterapkan otomatis hanya bila file ini ada; tanpa file,
   build tetap berhasil dan aplikasi berjalan tanpa fitur push.

## Langkah 3 — Isi kredensial server di backend

1. Di Firebase Console: **Project settings → Service accounts → Generate new private
   key** → unduh file JSON kunci layanan. **Jangan bagikan file ini ke siapa pun dan
   jangan di-commit.**
2. Simpan file JSON itu di server, di luar jangkauan web. Contoh lokasi di STB:

   ```text
   apps/backend/storage/app/firebase/kredensial-fcm.json
   ```

   (folder `storage/app/firebase/` sudah masuk `.gitignore`).
3. Di file `.env` backend, isi dua baris berikut (sudah ada contoh kosongnya di
   `.env.example`):

   ```dotenv
   FCM_PROJECT_ID=<Project ID proyek Firebase — lihat Project settings → General>
   FCM_CREDENTIALS=firebase/kredensial-fcm.json
   ```

   `FCM_CREDENTIALS` yang relatif dibaca relatif terhadap folder `storage/app/`
   backend (jadi contoh di atas menunjuk ke
   `storage/app/firebase/kredensial-fcm.json`, tempat file diletakkan pada
   Langkah 2); path absolut di server juga diterima. (Koreksi 2026-12-04:
   contoh lama `storage/app/firebase/...` menghasilkan path ganda
   `storage/app/storage/app/...` sehingga FCM terbaca nonaktif.)
4. Restart backend (di STB: deploy/restart container aplikasi seperti biasa).

## Langkah 4 — Uji coba

1. Pasang APK hasil build Langkah 2 di HP petugas, lalu login.
2. Android 13+ akan meminta izin notifikasi — izinkan. (Token perangkat terdaftar
   otomatis; bisa dicek di database: kolom `fcm_token` tabel `perangkat` terisi.)
3. Di Web Admin, buat jadwal baru untuk petugas tersebut.
4. Notifikasi "Tugas jimpitan …" seharusnya tiba (aplikasi tertutup pun diterima).
   Ketuk notifikasi → aplikasi membuka daftar tugas.

## Catatan

- Khusus **Android**. iPhone/PWA tidak menerima notifikasi ini (sesuai keputusan).
- Token terikat pada perangkat yang login: ganti HP atau login ulang akan
  mendaftarkan token baru secara otomatis. Logout mencabut perangkat, sehingga
  perangkat yang sudah keluar tidak menerima push lagi.
- Kanal notifikasi Android: `tugas_jimpitan` ("Tugas Jimpitan").
- Biaya: FCM gratis untuk skala RT.
