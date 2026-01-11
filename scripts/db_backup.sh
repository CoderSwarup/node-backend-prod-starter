#!/usr/bin/env bash

set -euo pipefail

DB_HOST="${DATABASE_HOST:-localhost}"
DB_PORT="${DATABASE_PORT:-5432}"
DB_NAME="${DATABASE_NAME:-}"
DB_USER="${DATABASE_USER:-}"
DB_PASS="${DATABASE_PASSWORD:-}"

BACKUP_DIR="${BACKUP_DIR:-/backups}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-7}"

S3_ENABLED="${S3_BACKUP_ENABLED:-false}"
S3_BUCKET="${S3_BUCKET_NAME:-}"
S3_PREFIX="${S3_BUCKET_PREFIX:-db-backups}"

TIMESTAMP=$(date +%Y-%m-%d_%H%M%S)
BACKUP_RUN_DIR="${BACKUP_DIR}/${TIMESTAMP}"
LOG_FILE="${BACKUP_RUN_DIR}/backup.log"

log() {
    # Ensure DIR exists before first log entry
    mkdir -p "$BACKUP_RUN_DIR"
    echo "[$(date +'%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

error_exit() {
    log "ERROR: $1"
    exit 1
}

if [[ -z "$DB_NAME" || -z "$DB_USER" || -z "$DB_PASS" ]]; then
    # We can't log to the subfolder yet if we exit here, but we'll try
    echo "ERROR: Missing required database environment variables (DATABASE_NAME, DATABASE_USER, DATABASE_PASSWORD)."
    exit 1
fi

if ! command -v pg_dump &> /dev/null; then
    error_exit "pg_dump binary not found."
fi

if [[ "$S3_ENABLED" == "true" ]]; then
    if ! command -v aws &> /dev/null; then
        error_exit "AWS CLI binary not found but S3 backup is enabled."
    fi
    if [[ -z "$S3_BUCKET" ]]; then
        error_exit "S3_BUCKET_NAME is required when S3 backup is enabled."
    fi
fi

log "Starting backup for database: ${DB_NAME}"
log "Backup directory: ${BACKUP_RUN_DIR}"

export PGPASSWORD="$DB_PASS"

# 1. Schema-only backup
log "Exporting schema..."
if ! pg_dump -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -s | gzip > "${BACKUP_RUN_DIR}/${DB_NAME}_schema.sql.gz"; then
    unset PGPASSWORD
    error_exit "Schema dump failed."
fi

# 2. Data-only backup
log "Exporting data..."
if ! pg_dump -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -a | gzip > "${BACKUP_RUN_DIR}/${DB_NAME}_data.sql.gz"; then
    unset PGPASSWORD
    error_exit "Data dump failed."
fi

unset PGPASSWORD

log "Backup completed locally in: ${BACKUP_RUN_DIR}"

if [[ "$S3_ENABLED" == "true" ]]; then
    s3_path="s3://${S3_BUCKET}/${S3_PREFIX}/${TIMESTAMP}/"
    log "Uploading folder to S3: ${s3_path}"
    if ! aws s3 cp "$BACKUP_RUN_DIR" "$s3_path" --recursive; then
        log "WARNING: S3 upload failed. Local backup remains at ${BACKUP_RUN_DIR}"
    else
        log "S3 upload successful."
    fi
fi

log "Cleaning up backups older than ${RETENTION_DAYS} days in ${BACKUP_DIR}"
# Find directories (not files) and remove them based on retention
find "$BACKUP_DIR" -maxdepth 1 -type d -mtime +"${RETENTION_DAYS}" -not -path "$BACKUP_DIR" -exec rm -rf {} +
log "Cleanup finished."

log "Backup process completed successfully."
