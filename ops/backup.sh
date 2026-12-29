#!/bin/sh
set -eu
umask 077
: "${MONGO_URI:?Set MONGO_URI}" "${BACKUP_DIR:?Set BACKUP_DIR}"
mkdir -p "$BACKUP_DIR"
path="$BACKUP_DIR/lms-$(date -u +%Y%m%dT%H%M%SZ).gz"
mongodump --uri="$MONGO_URI" --archive="$path.partial" --gzip
gzip -t "$path.partial"
mv "$path.partial" "$path"
