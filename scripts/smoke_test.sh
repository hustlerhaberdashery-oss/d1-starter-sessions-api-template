#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────
# Post-migration smoke test. Hits every critical endpoint on the new
# host and reports pass/fail. Run this against your new backend after
# Vercel/Railway deploy lands and DNS resolves.
#
# USAGE:
#   bash scripts/smoke_test.sh https://api.suzerain.online
#   bash scripts/smoke_test.sh http://localhost:8001        # local
# ─────────────────────────────────────────────────────────────────────
set -uo pipefail

API="${1:-${REACT_APP_BACKEND_URL:-http://localhost:8001}}"
API="${API%/}"

pass=0
fail=0

check() {
  local label="$1" url="$2" expect="${3:-200}"
  local t0 t1 code dur
  t0=$(python3 -c 'import time;print(int(time.time()*1000))')
  code=$(curl -s -o /tmp/.smoke_body -w "%{http_code}" "$url" || echo "000")
  t1=$(python3 -c 'import time;print(int(time.time()*1000))')
  dur=$((t1 - t0))
  if [ "$code" = "$expect" ]; then
    echo "  ✓ $label  ($dur ms · HTTP $code)"
    pass=$((pass + 1))
  else
    echo "  ✗ $label  (got HTTP $code, expected $expect)"
    head -c 240 /tmp/.smoke_body 2>/dev/null && echo
    fail=$((fail + 1))
  fi
}

echo "▸ Smoke testing: $API"
echo ""

check "Auth health"             "$API/api/auth/me"                                401
check "Cerebro council roster"  "$API/api/cerebro/council"                        200
check "Pricing"                 "$API/api/pricing"                                200
check "Content/featured"        "$API/api/content/featured"                       200
check "Content/cast (hive)"     "$API/api/content/hive"                           200
check "SHUG WHITESHOW M3U"      "$API/api/shug-whiteshow/playlist.m3u8"           200
check "SHUG items"              "$API/api/shug-whiteshow/items"                   200
check "TikTok feed"             "$API/api/tiktok/feed"                            200
check "TikTok handles"          "$API/api/tiktok/feed/handles"                    200
check "Commercials queue"       "$API/api/commercials/queue?count=3"              200
check "Commercials targets"     "$API/api/commercials/targets"                    200
check "CEREBRO news health"     "$API/api/news/cerebro/health"                    200
check "CEREBRO news list"       "$API/api/news/cerebro?limit=3"                   200
check "News (WP RSS)"           "$API/api/news?limit=3"                           200
check "Surfaces · d1"           "$API/api/surfaces/d1"                            200
check "Sovereign IP list"       "$API/api/sovereign-ip"                           200
check "Cinema catalog"          "$API/api/content/cinema"                         200

echo ""
echo "─────────────────────────────────────────────────"
echo "  PASS: $pass    FAIL: $fail"
if [ "$fail" -ne 0 ]; then
  echo "  ⚠  $fail endpoint(s) failed — check backend logs + env vars."
  exit 1
fi
echo "  ✓ All critical endpoints healthy."
