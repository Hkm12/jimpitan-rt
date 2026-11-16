#!/usr/bin/env bash
# =============================================================================
# Backup harian Jimpitan RT (A-73, R-32)
#  1. pg_dump format custom  → dienkripsi age (kunci publik)
#  2. Arsip lampiran Laravel → dienkripsi age
#  3. Rotasi: N harian + M mingguan (Minggu)
#  4. Opsional: salin ke luar STB via rclone, ping pemantau
# Konfigurasi: /etc/jimpitan/backup.env (lihat backup.env.example)
# =============================================================================
set -euo pipefail
umask 077

: "${DB_NAME:?DB_NAME belum diisi}"
: "${BACKUP_DIR:?BACKUP_DIR belum diisi}"
: "${AGE_RECIPIENT:?AGE_RECIPIENT belum diisi}"
DB_USER="${DB_USER:-jimpitan}"
STORAGE_DIR="${STORAGE_DIR:-}"
RETENSI_HARIAN="${RETENSI_HARIAN:-7}"
RETENSI_MINGGUAN="${RETENSI_MINGGUAN:-4}"
RCLONE_TUJUAN="${RCLONE_TUJUAN:-}"
PING_URL="${PING_URL:-}"

log() { echo "[backup $(date '+%F %T')] $*"; }

stempel="$(date +%Y%m%d-%H%M%S)"
harian="$BACKUP_DIR/harian"
mingguan="$BACKUP_DIR/mingguan"
mkdir -p "$harian" "$mingguan"

db_berkas="$harian/jimpitan-db-$stempel.dump.age"
log "Mencadangkan database $DB_NAME ..."
pg_dump --format=custom --no-owner --dbname="$DB_NAME" --username="$DB_USER" \
    | age --encrypt --recipient "$AGE_RECIPIENT" --output "$db_berkas.tmp"
mv "$db_berkas.tmp" "$db_berkas"
log "Database: $(du -h "$db_berkas" | cut -f1)"

if [[ -n "$STORAGE_DIR" && -d "$STORAGE_DIR" ]]; then
    berkas_lampiran="$harian/jimpitan-lampiran-$stempel.tar.gz.age"
    tar -C "$STORAGE_DIR" -czf - . | age --encrypt --recipient "$AGE_RECIPIENT" --output "$berkas_lampiran.tmp"
    mv "$berkas_lampiran.tmp" "$berkas_lampiran"
    log "Lampiran: $(du -h "$berkas_lampiran" | cut -f1)"
fi

# Salinan mingguan setiap Minggu (date +%u = 7).
if [[ "$(date +%u)" == "7" ]]; then
    cp -p "$harian"/*-"$stempel".* "$mingguan"/
    log "Salinan mingguan dibuat."
fi

# Rotasi: simpan N set terbaru (satu set = satu stempel).
rotasi() {
    local folder="$1" simpan="$2"
    ls -1 "$folder" | sed -E 's/.*-([0-9]{8}-[0-9]{6})\..*/\1/' | sort -u | head -n -"$simpan" | while read -r lama; do
        rm -f "$folder"/*-"$lama".*
        log "Dihapus (rotasi): $lama di $(basename "$folder")"
    done
}
rotasi "$harian" "$RETENSI_HARIAN"
rotasi "$mingguan" "$RETENSI_MINGGUAN"

if [[ -n "$RCLONE_TUJUAN" ]]; then
    log "Menyalin ke $RCLONE_TUJUAN ..."
    rclone copy "$BACKUP_DIR" "$RCLONE_TUJUAN" --transfers 2 --quiet
fi

date -Iseconds > "$BACKUP_DIR/TERAKHIR_SUKSES"
[[ -n "$PING_URL" ]] && curl -fsS -m 10 --retry 3 "$PING_URL" > /dev/null || true
log "Selesai."
