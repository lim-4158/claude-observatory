#!/usr/bin/env bash
set -euo pipefail

INPUT=$(cat)
LOG_DIR="$HOME/.claude/logs"

TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%S.000Z")
SESSION_ID=$(echo "$INPUT" | jq -r '.session_id // empty')

[ -z "$SESSION_ID" ] && exit 0

jq -n -c \
  --arg event "session_end" \
  --arg ts "$TIMESTAMP" \
  --arg sid "$SESSION_ID" \
  '{event:$event,timestamp:$ts,session_id:$sid}' \
  >> "$LOG_DIR/index.jsonl"

exit 0
