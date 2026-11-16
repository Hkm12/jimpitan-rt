# Infrastruktur — Deploy ke STB Home Server

Panduan memasang Jimpitan RT di STB (Set-Top Box) berbasis Linux, dari STB kosong sampai bisa diakses petugas dan pengurus.
Rujukan risiko dan keputusan ada di [`docs/04-keamanan-risiko.md`](../docs/04-keamanan-risiko.md) dan [`docs/00-keputusan-dan-asumsi.md`](../docs/00-keputusan-dan-asumsi.md) (A-70..A-74).

## Isi folder

| Folder/berkas | Isi | Dipasang ke |
|---------------|-----|-------------|
| `scripts/provisi-stb.sh` | Pemasangan sekali jalan: NTP, Nginx, PHP ≥ 8.3, PostgreSQL, firewall, update otomatis, user & folder | — (dijalankan root) |
| `scripts/deploy.sh` | Deploy/update aplikasi (mode perawatan, migrasi, cache, Web Admin) | — (dijalankan user `jimpitan`) |
| `scripts/cek-kesehatan.sh` | Cek API, NTP, disk, umur backup | systemd timer 15 menit |
| `backup/backup.sh` | Backup harian terenkripsi + rotasi + salin ke luar STB | systemd timer 02:30 |
| `backup/restore.sh` | Pulihkan backup ke database | manual |
| `backup/uji-restore.sh` | Uji restore otomatis ke DB sementara | manual, bulanan |
| `backup/backup.env.example` | Konfigurasi backup & cek kesehatan | `/etc/jimpitan/backup.env` |
| `nginx/jimpitan.conf`, `nginx/jimpitan-php.conf` | Virtual host + snippet FastCGI | `/etc/nginx/sites-available/jimpitan`, `/etc/nginx/snippets/` |
| `php/jimpitan-fpm.conf` | Pool PHP-FPM hemat RAM (`pm = ondemand`) | `/etc/php/<versi>/fpm/pool.d/` |
| `postgresql/jimpitan-stb.conf` | Tuning PostgreSQL untuk RAM ±2 GB, hanya localhost | `/etc/postgresql/<versi>/main/conf.d/` |
| `systemd/*` | Timer scheduler Laravel, backup, cek kesehatan | `/etc/systemd/system/` |
| `cloudflared/config.yml.example` | Contoh Cloudflare Tunnel | `/etc/cloudflared/config.yml` |
| `logrotate/jimpitan` | Rotasi log | `/etc/logrotate.d/jimpitan` |
| `env/backend.env.production.example` | `.env` produksi backend | `/srv/jimpitan/apps/backend/.env` |
| `env/sudoers-jimpitan` | Izin reload PHP-FPM untuk deploy | `/etc/sudoers.d/jimpitan` |

Seluruh pemasangan konfigurasi di atas dilakukan otomatis oleh `provisi-stb.sh`.

## Topologi

```
HP petugas / browser pengurus
        │ HTTPS
        ▼
   Cloudflare ──(Tunnel, tanpa port terbuka di router)──► cloudflared (di STB)
                                                              │ http://127.0.0.1:80
                                                              ▼
                                                    Nginx (/var/www/jimpitan-web)
                                                     ├── /             → Web Admin (file statis)
                                                     └── /api, /sanctum → PHP-FPM → Laravel (/srv/jimpitan/apps/backend)
                                                                                          │ socket Unix (peer auth)
                                                                                          ▼
                                                                                   PostgreSQL (localhost)
                                                                                   data di SSD USB
systemd timer: scheduler (tiap menit) · backup (02:30) · cek kesehatan (tiap 15 menit)
```

## Prasyarat

| Item | Minimum | Catatan |
|------|---------|---------|
| STB | arm64 (aarch64), RAM 2 GB | armv7 32-bit belum diuji (A-70) |
| OS | Armbian/Debian 12–13 atau Ubuntu 24.04 | Debian 12: PHP 8.3 diambil dari packages.sury.org |
| Penyimpanan data | SSD/HDD USB | Jangan simpan database di eMMC/kartu SD (A-72, R-30) |
| Listrik | UPS mini | R-31 |
| Domain | Domain sendiri yang dikelola Cloudflare (gratis) | Untuk Cloudflare Tunnel (T-06) |

---

## 1. Siapkan STB

1. Pasang Armbian/Debian ke STB, sambungkan ke LAN, dan aktifkan SSH (pakai kunci SSH, bukan password).
2. Pasang SSD USB, lalu mount permanen di `/mnt/data` lewat `/etc/fstab` (pakai UUID, opsi `defaults,noatime,nofail`).

## 2. Provisioning

```bash
sudo git clone https://github.com/Hkm12/jimpitan-rt.git /srv/jimpitan
```
```bash
sudo bash /srv/jimpitan/infra/scripts/provisi-stb.sh
```

Skrip ini idempoten (aman dijalankan ulang). Isinya:
- zona waktu Asia/Jakarta dan chrony (NTP);
- Nginx, PHP-FPM, PostgreSQL, Composer, age, rclone;
- user sistem `jimpitan` dan database `jimpitan` (autentikasi *peer* tanpa password);
- konfigurasi dari folder ini;
- firewall (SSH/HTTP hanya dari LAN), *unattended-upgrades*, dan pembatasan journald.

> ⚠️ Firewall hanya mengizinkan SSH dari jaringan lokal. Jalankan provisioning saat Anda terhubung dari LAN.

## 3. Pindahkan data PostgreSQL ke SSD (wajib, R-30)

```bash
sudo systemctl stop postgresql
```
```bash
sudo rsync -a /var/lib/postgresql/ /mnt/data/postgresql/
```
Ubah `data_directory` di `/etc/postgresql/<versi>/main/postgresql.conf` menjadi `/mnt/data/postgresql/<versi>/main`, lalu:
```bash
sudo systemctl start postgresql
```
```bash
sudo -u postgres psql -c "SHOW data_directory;"
```
Setelah dipastikan berjalan, folder lama di `/var/lib/postgresql` boleh dihapus.

## 4. Akses internet lewat Cloudflare Tunnel (A-71)

1. Daftarkan domain di Cloudflare.
2. Pasang `cloudflared` di STB. Pilih paket untuk arm64 dari halaman rilis resmi Cloudflare.
3. Login dan buat tunnel:
   ```bash
   cloudflared tunnel login
   ```
   ```bash
   cloudflared tunnel create jimpitan
   ```
4. Salin `cloudflared/config.yml.example` ke `/etc/cloudflared/config.yml`, lalu isi ID tunnel dan hostname.
5. Arahkan DNS dan jalankan sebagai layanan:
   ```bash
   cloudflared tunnel route dns jimpitan jimpitan.domain-anda.id
   ```
   ```bash
   sudo cloudflared service install
   ```

Tidak ada port yang perlu dibuka di router, dan HTTPS diurus Cloudflare. Untuk akses SSH dari luar rumah, gunakan Tailscale. Jangan membuka port 22 ke internet.

## 5. Deploy aplikasi

**Backend (pertama kali):**
```bash
sudo -u jimpitan cp /srv/jimpitan/infra/env/backend.env.production.example /srv/jimpitan/apps/backend/.env
```
Edit `.env`: isi `APP_URL`, `SANCTUM_STATEFUL_DOMAINS` (domain Anda), dan `JIMPITAN_ADMIN_PASSWORD` sementara. Lalu:
```bash
sudo -u jimpitan bash -c 'cd /srv/jimpitan/apps/backend && composer install --no-dev -o && php artisan key:generate && php artisan migrate --force && php artisan db:seed --force'
```
Kosongkan lagi `JIMPITAN_ADMIN_PASSWORD` setelah Super Admin dibuat, lalu jalankan `chmod 600 .env`.
Simpan `APP_KEY` di pengelola password. Tanpa `APP_KEY`, sesi dan data terenkripsi tidak bisa dibaca.

**Web Admin:** build di laptop atau CI, karena build Node di STB lambat dan boros RAM:
```bash
cd apps/web-admin && npm ci && npm run build
```
```bash
rsync -a --delete dist/ jimpitan@stb:/tmp/web-dist/
```

**Deploy / update berikutnya** (di STB):
```bash
sudo -u jimpitan /srv/jimpitan/infra/scripts/deploy.sh --ref v1.0.0 --web-dist /tmp/web-dist
```
Skrip deploy menjalankan:
1. mode perawatan;
2. checkout versi;
3. `composer install --no-dev`;
4. migrasi;
5. cache konfigurasi dan rute;
6. salin Web Admin;
7. reload PHP-FPM.

Jika salah satu langkah gagal, aplikasi tetap dikeluarkan dari mode perawatan.

**Cek:**
```bash
curl -s http://127.0.0.1/api/v1/health
```
```bash
systemctl list-timers 'jimpitan-*'
```

## 6. Backup & pemulihan (A-73, R-32)

1. Buat pasangan kunci **di laptop pengurus**, bukan di STB:
   ```bash
   age-keygen -o kunci-backup-jimpitan.txt
   ```
   Simpan berkas kunci privat ini di pengelola password dan flashdisk cadangan. **Tanpa kunci ini backup tidak bisa dibuka.**
2. Di STB, salin `backup/backup.env.example` ke `/etc/jimpitan/backup.env` dan isi `AGE_RECIPIENT` dengan kunci **publik** (`age1...`) serta `BACKUP_DIR` di SSD. Lalu:
   ```bash
   sudo chown root:jimpitan /etc/jimpitan/backup.env && sudo chmod 640 /etc/jimpitan/backup.env
   ```
   ```bash
   sudo systemctl enable --now jimpitan-backup.timer
   ```
   ```bash
   sudo systemctl start jimpitan-backup.service && journalctl -u jimpitan-backup -n 20
   ```
3. **Salinan di luar STB:** jalankan `rclone config` sebagai user `jimpitan` (mis. Google Drive), lalu isi `RCLONE_TUJUAN`. Backup sudah terenkripsi sebelum diunggah.
4. **Uji restore bulanan** (bawa kunci privat sebentar ke STB lalu hapus lagi):
   ```bash
   sudo BACKUP_DIR=/mnt/data/jimpitan/backup /srv/jimpitan/infra/backup/uji-restore.sh /path/kunci-backup-jimpitan.txt
   ```
5. **Pemulihan nyata:**
   1. Pulihkan ke database baru:
      ```bash
      sudo /srv/jimpitan/infra/backup/restore.sh --berkas <jimpitan-db-*.dump.age> --kunci <kunci.txt> --ke-db jimpitan_pulih
      ```
   2. Periksa datanya.
   3. Ubah `DB_DATABASE` di `.env`, lalu jalankan `php artisan config:cache`.
   4. Pulihkan lampiran:
      ```bash
      age -d -i kunci.txt jimpitan-lampiran-*.tar.gz.age | sudo -u jimpitan tar -xz -C /srv/jimpitan/apps/backend/storage/app/private
      ```

Retensi bawaan adalah 7 backup harian dan 4 backup mingguan. Semua skrip backup sudah diuji: backup → rotasi → restore → verifikasi trigger pelindung.

## 7. Pemantauan

- `jimpitan-cek-kesehatan.timer` memeriksa API, sinkronisasi jam, disk (≥ 80%), dan umur backup (> 30 jam) setiap 15 menit. Lihat hasilnya:
  ```bash
  systemctl status jimpitan-cek-kesehatan
  ```
- Notifikasi ke HP (opsional): isi `PING_URL` (mis. healthchecks.io) agar Anda mendapat peringatan bila backup berhenti.
- Log: `/srv/jimpitan/apps/backend/storage/logs/`, `/var/log/nginx/jimpitan.*.log`, dan `journalctl -u 'jimpitan-*'`.

## 8. Checklist keamanan produksi

- [ ] `APP_DEBUG=false`, `APP_ENV=production`, `.env` ber-chmod 600.
- [ ] `JIMPITAN_CEK_NTP=true` dan `timedatectl` menunjukkan *System clock synchronized: yes* (R-13).
- [ ] PostgreSQL hanya `localhost` (`ss -tlnp | grep 5432`).
- [ ] Tidak ada port terbuka di router; akses publik hanya lewat Cloudflare Tunnel.
- [ ] SSH dengan kunci saja (`PasswordAuthentication no`, `PermitRootLogin no`).
- [ ] Backup harian berjalan, salinan di luar STB ada, dan uji restore terakhir < 1 bulan.
- [ ] Kunci privat backup dan `APP_KEY` tersimpan di luar STB.
- [ ] UPS terpasang.

## 9. Pemecahan masalah

| Gejala | Periksa |
|--------|---------|
| Absensi ditolak `JAM_SERVER_BELUM_SINKRON` | `timedatectl`, `chronyc tracking`; STB tanpa baterai RTC butuh internet saat boot |
| 502 Bad Gateway | `systemctl status php*-fpm`, socket `/run/php/jimpitan-fpm.sock` |
| Login Web Admin gagal 419 | `SANCTUM_STATEFUL_DOMAINS` & `APP_URL` harus sama dengan domain yang dibuka |
| Rate limit login tidak akurat / semua IP sama | Pastikan cloudflared terhubung ke `127.0.0.1` (header `CF-Connecting-IP` dipakai Nginx) |
| Disk penuh | `du -sh /mnt/data/jimpitan/backup/*`, turunkan retensi, cek `journalctl --disk-usage` |
