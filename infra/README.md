# Infrastruktur — STB Home Server

> **Status:** rencana. Konfigurasi dan skrip akan dibuat pada **Tahap 6**, setelah spesifikasi STB diketahui (T-05).

## Isi folder (rencana)

| Folder | Isi |
|--------|-----|
| `nginx/` | Konfigurasi virtual host: file statis Web Admin di `/`, proxy `/api` dan `/sanctum` ke PHP-FPM, header keamanan |
| `backup/` | Skrip `pg_dump` terenkripsi, unggah ke luar STB, rotasi, dan skrip **restore** |
| `scripts/` | Skrip instalasi/provisioning, unit systemd (scheduler, queue), health check |

## Topologi produksi

```
Internet ──► Cloudflare (HTTPS) ──► cloudflared (Tunnel, di STB)
                                          │
                                          ▼
                                 Nginx :80 (localhost)
                                  ├── /            → apps/web-admin/dist
                                  └── /api, /sanctum → PHP-FPM (Laravel)
                                                          │
                                                          ▼
                                                PostgreSQL (localhost)
                                                data di SSD USB
```

## Rencana lingkungan STB

| Item | Rencana | Rujukan |
|------|---------|---------|
| OS | Armbian/Debian arm64 | A-70 |
| Instalasi | Native (paket + systemd), hemat RAM; Docker Compose sebagai alternatif | 02-arsitektur §5 |
| Penyimpanan | Data PostgreSQL & lampiran di SSD/HDD USB, bukan eMMC/SD | A-72, R-30 |
| Akses publik | Cloudflare Tunnel, tanpa port terbuka di router | A-71, R-33 |
| Akses admin server | SSH key-only via LAN atau Tailscale | R-33 |
| Jam | chrony/NTP wajib dan dipantau | A-74, R-13 |
| Listrik | UPS mini; layanan otomatis jalan saat boot | R-31 |
| Firewall | `ufw` default deny incoming | R-33 |
| Update | `unattended-upgrades` untuk patch keamanan | R-38 |

## Rencana backup

| Item | Rencana |
|------|---------|
| Jadwal | Harian (malam hari) via systemd timer |
| Metode | `pg_dump -Fc` + arsip folder lampiran |
| Enkripsi | `age` atau `gpg`; kunci disimpan terpisah dari server |
| Tujuan | Lokal (SSD) + salinan di luar STB (cloud storage via `rclone`) |
| Retensi | 7 harian + 4 mingguan (+ bulanan opsional) |
| Uji | **Restore percobaan setiap bulan** ke database sementara |

## Informasi yang dibutuhkan (T-05, T-06)
- Merek/tipe STB, CPU (arm64 atau armv7), RAM, dan penyimpanan.
- OS yang terpasang saat ini.
- Apakah sudah memiliki domain sendiri.
- Kecepatan dan stabilitas internet rumah.
