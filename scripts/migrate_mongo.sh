#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────
# Dump every MongoDB collection from the current pod's Mongo into a
# single tar.gz ready for restore on MongoDB Atlas.
#
# USAGE (from inside the Emergent pod):
#   bash scripts/migrate_mongo.sh
#
# Output: /tmp/flixx_dump.tar.gz   (download via Save-to-GitHub or
#         move to /app/exports/ and grab through the UI)
#
# RESTORE on the new host (MongoDB Atlas / self-hosted):
#   tar xzf flixx_dump.tar.gz
#   mongorestore --uri="$NEW_MONGO_URL" --drop flixx_dump/flixx_engine/
# ─────────────────────────────────────────────────────────────────────
set -euo pipefail

# Load .env if running locally; on Emergent the vars are already exported.
if [ -f "/app/backend/.env" ]; then
  # shellcheck disable=SC1091
  set -a; . /app/backend/.env; set +a
fi

: "${MONGO_URL:?MONGO_URL not set — make sure /app/backend/.env is populated}"
: "${DB_NAME:=flixx_engine}"

OUT_DIR="${1:-/tmp/flixx_dump}"
TAR_OUT="${OUT_DIR}.tar.gz"

# Wipe any prior partial dump
rm -rf "$OUT_DIR" "$TAR_OUT"
mkdir -p "$OUT_DIR"

echo "▸ Dumping database: $DB_NAME"
echo "▸ Target directory:  $OUT_DIR"
mongodump --uri="$MONGO_URL" --db="$DB_NAME" --out="$OUT_DIR" --quiet

# Compress for transport
cd "$(dirname "$OUT_DIR")"
tar czf "$(basename "$TAR_OUT")" "$(basename "$OUT_DIR")"

echo ""
echo "✓ Dump complete."
echo "  Archive: $TAR_OUT"
echo "  Size:    $(du -h "$TAR_OUT" | cut -f1)"
echo ""
echo "Critical collections in this dump:"
echo "  · users               — admin + member accounts (bcrypt hashes intact)"
echo "  · sznx_ledger         — Watch-to-Earn entries (DO NOT LOSE)"
echo "  · subscriptions       — Stripe tier mappings"
echo "  · shug_artifacts      — SHUG WHITESHOW M3U vault"
echo "  · tiktok_posts        — Zapier ingest"
echo "  · cerebro_drafts      — auto-drafted news"
echo "  · council_threads     — chat memory per user/entity"
echo "  · citizen_unlocks     — tier 5 sovereignty unlocks"
echo "  · sovereign_ip        — TikTok IP registry"
echo "  · kindle_books        — banned book catalog"
echo ""
echo "Restore on new host with:"
echo "  tar xzf $(basename "$TAR_OUT")"
echo "  mongorestore --uri=\"\$NEW_MONGO_URL\" --drop $(basename "$OUT_DIR")/$DB_NAME/"
