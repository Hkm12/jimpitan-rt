#!/usr/bin/env bash
# =============================================================================
# Provisioning STB untuk Jimpitan RT — Debian/Armbian 12-13 atau Ubuntu 24.04 (arm64/amd64).
# Jalankan SEKALI sebagai root:  sudo bash provisi-stb.sh
# Idempoten: aman dijalankan ulang. Tidak memindahkan data PostgreSQL ke SSD (lihat README §3).
#
# Yang dipasang/diatur:
#   zona waktu Asia/Jakarta + chrony (NTP, R-13) · nginx · PHP >= 8.3 + FPM · PostgreSQL ·
#   composer · age · rclone · ufw (default deny, R-33) · unattended-upgrades (R-38) ·
#   journald hemat tulis (R-30) · user sistem "jimpitan" · folder /srv/jimpitan
# =============================================================================
set -euo pipefail
[[ $EUID -eq 0 ]] || { echo "Jalankan sebagai root (sudo)." >&2; exit 1; }

REPO_DIR="${REPO_DIR:-/srv/jimpitan}"
log() { echo -e "\n==> $*"; }

. /etc/os-release
log "Sistem: $PRETTY_NAME ($(dpkg --print-architecture)), RAM $(free -m | awk '/Mem:/{print $2}') MB"
[[ "$(dpkg --print-architecture)" =~ ^(arm64|amd64)$ ]] || echo "PERINGATAN: arsitektur selain arm64/amd64 belum diuji (A-70)."

log "Zona waktu & NTP (R-13)"
timedatectl set-timezone Asia/Jakarta
apt-get update -qq
DEBIAN_FRONTEND=noninteractive apt-get install -y -qq chrony curl ca-certificates gnupg lsb-release unzip git ufw \
    unattended-upgrades nginx postgresql age rclone logrotate rsync sudo
systemctl enable --now chrony

log "PHP >= 8.3"
versi_php_repo="$(apt-cache policy php8.4-fpm php8.3-fpm 2>/dev/null | awk '/^php8\.[34]-fpm:/{p=$1} /Candidate:/{ if ($2 != "(none)" && p) { print p; exit } }' | sed 's/-fpm://')"
if [[ -z "$versi_php_repo" ]]; then
    echo "PHP 8.3+ tidak ada di repo distro → menambahkan repo packages.sury.org"
    curl -fsSL https://packages.sury.org/php/apt.gpg -o /usr/share/keyrings/sury-php.gpg
    echo "deb [signed-by=/usr/share/keyrings/sury-php.gpg] https://packages.sury.org/php/ $VERSION_CODENAME main" > /etc/apt/sources.list.d/sury-php.list
    apt-get update -qq
    versi_php_repo="php8.3"
fi
PHP="$versi_php_repo"
DEBIAN_FRONTEND=noninteractive apt-get install -y -qq "$PHP-fpm" "$PHP-cli" "$PHP-pgsql" "$PHP-mbstring" "$PHP-xml" \
    "$PHP-intl" "$PHP-curl" "$PHP-zip" "$PHP-opcache"
PHP_VER="${PHP#php}"
echo "PHP terpasang: $(php -r 'echo PHP_VERSION;')"

if ! command -v composer > /dev/null; then
    log "Composer"
    curl -fsSL https://getcomposer.org/installer -o /tmp/composer-setup.php
    php /tmp/composer-setup.php --install-dir=/usr/local/bin --filename=composer --quiet
    rm /tmp/composer-setup.php
fi

log "PostgreSQL"
PG_VER="$(psql --version | grep -oE '[0-9]+' | head -1)"
[[ "$PG_VER" -ge 15 ]] || { echo "PostgreSQL $PG_VER terlalu lama (butuh >= 15)." >&2; exit 1; }
systemctl enable --now postgresql

log "User sistem & folder"
id jimpitan > /dev/null 2>&1 || useradd --system --create-home --home-dir /home/jimpitan --shell /bin/bash jimpitan
mkdir -p "$REPO_DIR" /var/www/jimpitan-web /etc/jimpitan /var/log/jimpitan
chown -R jimpitan:jimpitan "$REPO_DIR" /var/www/jimpitan-web /var/log/jimpitan
chmod 750 /etc/jimpitan && chown root:jimpitan /etc/jimpitan

# Database & role: autentikasi peer lewat socket (user OS jimpitan = role jimpitan), tanpa password.
sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname = 'jimpitan'" | grep -q 1 \
    || sudo -u postgres psql -qc "CREATE ROLE jimpitan LOGIN"
sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname = 'jimpitan'" | grep -q 1 \
    || sudo -u postgres psql -qc "CREATE DATABASE jimpitan OWNER jimpitan"

log "Pemasangan konfigurasi dari repo (jika repo sudah di-clone ke $REPO_DIR)"
INFRA="$REPO_DIR/infra"
if [[ -d "$INFRA" ]]; then
    install -m 644 "$INFRA/postgresql/jimpitan-stb.conf" "/etc/postgresql/$PG_VER/main/conf.d/jimpitan-stb.conf"
    systemctl restart postgresql

    install -m 644 "$INFRA/php/jimpitan-fpm.conf" "/etc/php/$PHP_VER/fpm/pool.d/jimpitan.conf"
    [[ -f "/etc/php/$PHP_VER/fpm/pool.d/www.conf" ]] && mv "/etc/php/$PHP_VER/fpm/pool.d/www.conf" "/etc/php/$PHP_VER/fpm/pool.d/www.conf.nonaktif"
    systemctl restart "$PHP-fpm"

    install -m 644 "$INFRA/nginx/jimpitan-php.conf" /etc/nginx/snippets/jimpitan-php.conf
    install -m 644 "$INFRA/nginx/jimpitan.conf" /etc/nginx/sites-available/jimpitan
    ln -sf /etc/nginx/sites-available/jimpitan /etc/nginx/sites-enabled/jimpitan
    rm -f /etc/nginx/sites-enabled/default
    nginx -t && systemctl reload nginx

    install -m 644 "$INFRA/logrotate/jimpitan" /etc/logrotate.d/jimpitan
    install -m 440 "$INFRA/env/sudoers-jimpitan" /etc/sudoers.d/jimpitan && visudo -cq
    for unit in "$INFRA"/systemd/*.{service,timer}; do install -m 644 "$unit" /etc/systemd/system/; done
    systemctl daemon-reload
    systemctl enable --now jimpitan-scheduler.timer jimpitan-cek-kesehatan.timer
    [[ -f /etc/jimpitan/backup.env ]] && systemctl enable --now jimpitan-backup.timer \
        || echo "CATATAN: isi /etc/jimpitan/backup.env lalu: systemctl enable --now jimpitan-backup.timer"
else
    echo "Repo belum ada di $REPO_DIR. Clone dulu, lalu jalankan skrip ini lagi."
fi

log "Firewall (R-33): tolak semua koneksi masuk kecuali SSH & HTTP dari LAN"
ufw default deny incoming > /dev/null
ufw default allow outgoing > /dev/null
ufw allow from 192.168.0.0/16 to any port 22 proto tcp > /dev/null
ufw allow from 192.168.0.0/16 to any port 80 proto tcp > /dev/null
ufw allow from 10.0.0.0/8 to any port 22 proto tcp > /dev/null
ufw allow from 172.16.0.0/12 to any port 22 proto tcp > /dev/null
echo "PERINGATAN: SSH hanya diizinkan dari jaringan lokal. Pastikan Anda terhubung dari LAN sebelum melanjutkan." 
ufw --force enable > /dev/null
ufw status | head -5

log "Update keamanan otomatis (R-38)"
dpkg-reconfigure -f noninteractive unattended-upgrades

log "Kurangi tulisan ke eMMC/SD (R-30): journald dibatasi"
mkdir -p /etc/systemd/journald.conf.d
cat > /etc/systemd/journald.conf.d/jimpitan.conf <<'CONF'
[Journal]
SystemMaxUse=100M
Compress=yes
CONF
systemctl restart systemd-journald

log "Selesai. Langkah berikutnya: lihat infra/README.md §3 (SSD), §4 (Cloudflare Tunnel), §5 (deploy)."
