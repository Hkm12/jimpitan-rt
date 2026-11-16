#!/usr/bin/env bash
# =============================================================================
# Cek kesehatan berkala (systemd timer tiap 15 menit). Keluar non-0 bila ada masalah
# sehingga terlihat di `systemctl status jimpitan-cek-kesehatan` & journal.
#   - API /health (database + NTP)          R-13
#   - Sinkronisasi jam (timedatectl)        R-13
#   - Pemakaian disk                        R-37
#   - Umur backup terakhir                  R-32
# =============================================================================
set -uo pipefail
API_HEALTH_URL="${API_HEALTH_URL:-http://127.0.0.1/api/v1/health}"
BATAS_DISK_PERSEN="${BATAS_DISK_PERSEN:-80}"
BATAS_UMUR_BACKUP_JAM="${BATAS_UMUR_BACKUP_JAM:-30}"
BACKUP_DIR="${BACKUP_DIR:-}"
masalah=0
lapor() { echo "MASALAH: $*"; masalah=1; }

if ! respon="$(curl -fsS -m 10 "$API_HEALTH_URL" 2>&1)"; then
    lapor "API tidak sehat: $respon"
else
    echo "API: $respon"
fi

if command -v timedatectl > /dev/null; then
    [[ "$(timedatectl show -p NTPSynchronized --value 2>/dev/null)" == "yes" ]] || lapor "Jam server belum tersinkron NTP"
fi

for titik in / ${BACKUP_DIR:+"$BACKUP_DIR"}; do
    pakai="$(df --output=pcent "$titik" 2>/dev/null | tail -1 | tr -dc '0-9')"
    [[ -n "$pakai" && "$pakai" -ge "$BATAS_DISK_PERSEN" ]] && lapor "Disk $titik terpakai ${pakai}%"
done

if [[ -n "$BACKUP_DIR" ]]; then
    if [[ -f "$BACKUP_DIR/TERAKHIR_SUKSES" ]]; then
        umur_jam=$(( ( $(date +%s) - $(date -d "$(cat "$BACKUP_DIR/TERAKHIR_SUKSES")" +%s) ) / 3600 ))
        [[ "$umur_jam" -le "$BATAS_UMUR_BACKUP_JAM" ]] || lapor "Backup terakhir ${umur_jam} jam lalu"
    else
        lapor "Belum pernah ada backup sukses di $BACKUP_DIR"
    fi
fi

[[ "$masalah" -eq 0 ]] && echo "SEHAT"
exit "$masalah"
