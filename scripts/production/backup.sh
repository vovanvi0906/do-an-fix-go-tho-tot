#!/usr/bin/env bash
set -euo pipefail
source "$(dirname -- "$0")/common.sh"
umask 077
: "${FIXGO_BACKUP_DIR:?Set private backup directory outside repository}"
mkdir -p -- "$FIXGO_BACKUP_DIR"
backup_dir=$(realpath -- "$FIXGO_BACKUP_DIR")
[[ $backup_dir != "$ROOT" && $backup_dir != "$ROOT/"* ]] || { echo 'Backup directory must be outside Git.' >&2; exit 1; }
retention=${FIXGO_RETENTION_DAYS:-14}
[[ $retention =~ ^[0-9]+$ && $retention -ge 2 ]] || { echo 'Retention must be >=2 days.' >&2; exit 1; }
exec 9>"$backup_dir/.backup.lock"
flock -n 9 || { echo 'Another backup is running.' >&2; exit 1; }
name="fixgo-backup-$(date -u +%Y%m%dT%H%M%SZ).dump"
[[ ! -e "$backup_dir/$name" ]] || { echo 'Backup timestamp already exists; retry next second.' >&2; exit 1; }
partial="$backup_dir/$name.partial"
trap 'rm -f -- "$partial"' EXIT
compose exec -T postgres pg_dump -U fixgo -d fixgo --format=custom --no-owner --no-acl > "$partial"
[[ -s $partial ]]
compose exec -T postgres pg_restore --list < "$partial" > /dev/null
mv -- "$partial" "$backup_dir/$name"
(cd -- "$backup_dir" && sha256sum "$name" > "$name.sha256")
# Only expire complete backups created by this script, after a verified new backup.
find "$backup_dir" -maxdepth 1 -type f -name 'fixgo-backup-????????T??????Z.dump' -mtime "+$retention" -exec rm -- {} {}.sha256 \;
printf 'Backup completed: %s\n' "$backup_dir/$name"
