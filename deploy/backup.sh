#!/bin/sh
# Daily database backup; run from cron on the VM, e.g.
#   15 2 * * * cd /opt/brb-kiosk/deploy && ./backup.sh
set -eu
mkdir -p backups
docker compose exec -T db pg_dump -U brb -d brb | gzip > "backups/brb-$(date +%F).sql.gz"
find backups -name 'brb-*.sql.gz' -mtime +30 -delete
