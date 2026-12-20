#!/usr/bin/env bash
set -euo pipefail
source "$(dirname -- "$0")/common.sh"
[[ $# -eq 2 && $1 = --restore-reviewed-empty-database ]] || { echo 'Usage: restore.sh --restore-reviewed-empty-database /private/fixgo-backup-TIMESTAMP.dump' >&2; exit 1; }
dump=$(realpath -- "$2")
[[ -f $dump && -f $dump.sha256 ]]
read -r expected_hash expected_name < "$dump.sha256"
[[ $expected_hash =~ ^[a-f0-9]{64}$ && $expected_name = "$(basename -- "$dump")" ]]
actual_hash=$(sha256sum -- "$dump")
[[ ${actual_hash%% *} = "$expected_hash" ]] || { echo 'STOP: backup checksum mismatch.' >&2; exit 1; }
count=$(compose exec -T postgres psql -U fixgo -d fixgo -At -v ON_ERROR_STOP=1 -c "SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_name <> 'spatial_ref_sys';")
[[ $count = 0 ]] || { echo 'STOP: target database is not empty; restore into a new isolated project.' >&2; exit 1; }
compose exec -T postgres pg_restore -U fixgo -d fixgo --no-owner --no-acl --exit-on-error --single-transaction < "$dump"
compose exec -T postgres psql -U fixgo -d fixgo -v ON_ERROR_STOP=1 -c 'SELECT version(); SELECT postgis_full_version();'
echo 'Restore completed. Verify migration history, row counts and business relations before switching traffic.'
