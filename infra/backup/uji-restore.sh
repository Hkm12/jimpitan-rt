#!/usr/bin/env bash
# =============================================================================
# Uji restore berkala (R-32): pulihkan backup TERBARU ke database sementara,
# periksa isinya, lalu hapus. Jalankan bulanan; kunci privat dibawa pengurus.
#
# Pemakaian: uji-restore.sh <kunci-privat-age.txt> [folder-backup]
# =============================================================================
set -euo pipefail
kunci="${1:?Kunci privat age wajib diberikan}"
folder="${2:-${BACKUP_DIR:-/mnt/data/jimpitan/backup}}/harian"
PSQL_ADMIN=(${PSQL_ADMIN:-sudo -u postgres psql})
db_uji="jimpitan_uji_restore_$(date +%s)"

terbaru="$(ls -1t "$folder"/jimpitan-db-*.dump.age 2>/dev/null | head -1 || true)"
[[ -n "$terbaru" ]] || { echo "Tidak ada backup di $folder" >&2; exit 1; }

bersihkan() { "${PSQL_ADMIN[@]}" -qc "DROP DATABASE IF EXISTS \"$db_uji\" WITH (FORCE)" || true; }
trap bersihkan EXIT

"$(dirname "$0")/restore.sh" --berkas "$terbaru" --kunci "$kunci" --ke-db "$db_uji"

periksa() { "${PSQL_ADMIN[@]}" -d "$db_uji" -tAc "$1"; }
echo "--- Hasil uji restore: $(basename "$terbaru")"
echo "Tabel            : $(periksa "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'")"
echo "Rumah            : $(periksa 'SELECT count(*) FROM rumah')"
echo "Pencatatan       : $(periksa 'SELECT count(*) FROM pencatatan_jimpitan')"
echo "Transaksi kas    : $(periksa 'SELECT count(*) FROM kas_transaksi')"
echo "Saldo kas RT     : $(periksa "SELECT coalesce((SELECT saldo FROM v_saldo_kas WHERE buku = 'kas_rt'), 0)")"
echo "Saldo kas denda  : $(periksa "SELECT coalesce((SELECT saldo FROM v_saldo_kas WHERE buku = 'denda'), 0)")"
echo "Audit log        : $(periksa 'SELECT count(*) FROM audit_log')"
trigger="$(periksa "SELECT count(*) FROM pg_trigger WHERE tgname IN ('kas_transaksi_lindungi_trg', 'audit_log_append_only_trg')")"
[[ "$trigger" == "2" ]] || { echo "GAGAL: trigger pelindung tidak lengkap ($trigger/2)" >&2; exit 1; }
echo "Trigger pelindung: lengkap"
echo "UJI RESTORE BERHASIL"
