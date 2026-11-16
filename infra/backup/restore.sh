#!/usr/bin/env bash
# =============================================================================
# Pulihkan backup Jimpitan RT ke sebuah database (R-32).
#
# Pemakaian:
#   restore.sh --berkas <jimpitan-db-*.dump.age> --kunci <kunci-privat-age.txt> --ke-db <nama_db> [--yakin]
#
# Keamanan:
#   - Database tujuan harus BELUM ada, KECUALI diberi --yakin (database lama akan DIHAPUS).
#   - Pulihkan ke database baru dulu (mis. jimpitan_pulih), periksa, lalu ganti DB_DATABASE di .env.
#   - Lampiran: age -d -i kunci.txt jimpitan-lampiran-*.tar.gz.age | tar -xz -C storage/app/private
# =============================================================================
set -euo pipefail

berkas="" kunci="" ke_db="" yakin=0
while [[ $# -gt 0 ]]; do
    case "$1" in
        --berkas) berkas="$2"; shift 2 ;;
        --kunci)  kunci="$2"; shift 2 ;;
        --ke-db)  ke_db="$2"; shift 2 ;;
        --yakin)  yakin=1; shift ;;
        *) echo "Argumen tidak dikenal: $1" >&2; exit 2 ;;
    esac
done
[[ -f "$berkas" && -f "$kunci" && -n "$ke_db" ]] || { sed -n '3,12p' "$0"; exit 2; }
[[ "$ke_db" =~ ^[a-z_][a-z0-9_]*$ ]] || { echo "Nama database tidak valid: $ke_db" >&2; exit 2; }

PSQL_ADMIN=(${PSQL_ADMIN:-sudo -u postgres psql})
PG_RESTORE=(${PG_RESTORE:-sudo -u postgres pg_restore})
PEMILIK="${DB_OWNER:-jimpitan}"

ada="$("${PSQL_ADMIN[@]}" -tAc "SELECT 1 FROM pg_database WHERE datname = '$ke_db'")"
if [[ "$ada" == "1" ]]; then
    if [[ "$yakin" -ne 1 ]]; then
        echo "Database $ke_db sudah ada. Tambahkan --yakin untuk MENGHAPUS dan menimpanya." >&2
        exit 3
    fi
    echo "Menghapus database lama $ke_db ..."
    "${PSQL_ADMIN[@]}" -qc "DROP DATABASE \"$ke_db\" WITH (FORCE)"
fi

"${PSQL_ADMIN[@]}" -qc "CREATE DATABASE \"$ke_db\" OWNER \"$PEMILIK\""
echo "Memulihkan $berkas → $ke_db ..."
age --decrypt --identity "$kunci" "$berkas" \
    | "${PG_RESTORE[@]}" --no-owner --role="$PEMILIK" --exit-on-error --dbname="$ke_db"
echo "Selesai. Periksa data, lalu arahkan DB_DATABASE di .env ke $ke_db bila perlu."
