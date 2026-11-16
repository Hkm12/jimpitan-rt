#!/usr/bin/env bash
# =============================================================================
# Deploy / update Jimpitan RT di STB. Jalankan sebagai user "jimpitan" dari mana saja:
#   /srv/jimpitan/infra/scripts/deploy.sh [--ref <tag|branch>] [--web-dist <folder-dist-web-admin>]
#
# Langkah: mode perawatan → git checkout → composer (tanpa dev) → migrate → cache →
#          salin build Web Admin → restart PHP-FPM → keluar mode perawatan.
# Web Admin sebaiknya di-build di laptop/CI (npm run build) lalu dikirim folder dist-nya,
# karena build Node di STB lambat & boros RAM.
# =============================================================================
set -euo pipefail
REPO_DIR="${REPO_DIR:-/srv/jimpitan}"
WEB_DIR="${WEB_DIR:-/var/www/jimpitan-web}"
ref="" web_dist=""
while [[ $# -gt 0 ]]; do
    case "$1" in
        --ref) ref="$2"; shift 2 ;;
        --web-dist) web_dist="$2"; shift 2 ;;
        *) echo "Argumen tidak dikenal: $1" >&2; exit 2 ;;
    esac
done
[[ "$(id -un)" == "jimpitan" ]] || { echo "Jalankan sebagai user jimpitan: sudo -u jimpitan $0 ..." >&2; exit 1; }

cd "$REPO_DIR"
BE="$REPO_DIR/apps/backend"
[[ -f "$BE/.env" ]] || { echo "Buat $BE/.env dulu (salin dari infra/env/backend.env.production.example)." >&2; exit 1; }

echo "==> Mode perawatan"
php "$BE/artisan" down --retry=30 || true
trap 'php "$BE/artisan" up' EXIT

echo "==> Ambil kode"
git fetch --tags --quiet origin
if [[ -n "$ref" ]]; then git checkout --quiet "$ref"; else git pull --ff-only --quiet; fi
echo "Versi: $(git describe --tags --always)"

echo "==> Dependensi PHP"
cd "$BE"
composer install --no-dev --optimize-autoloader --no-interaction --quiet

echo "==> Migrasi database"
php artisan migrate --force
php artisan db:seed --class=PengaturanSeeder --force

echo "==> Cache konfigurasi"
php artisan optimize:clear > /dev/null
php artisan config:cache
php artisan route:cache
php artisan event:cache

if [[ -n "$web_dist" ]]; then
    echo "==> Web Admin"
    [[ -f "$web_dist/index.html" ]] || { echo "$web_dist/index.html tidak ada." >&2; exit 1; }
    rsync -a --delete "$web_dist"/ "$WEB_DIR"/
fi

echo "==> Muat ulang PHP-FPM (opcache)"
sudo /usr/bin/systemctl reload "php$(php -r 'echo PHP_MAJOR_VERSION.".".PHP_MINOR_VERSION;')-fpm" \
    || echo "PERINGATAN: reload php-fpm gagal; jalankan manual sebagai root."

echo "==> Selesai. Cek: curl -s http://127.0.0.1/api/v1/health"
