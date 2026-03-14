#!/usr/bin/env bash
set -euo pipefail

INPUT=$(cat)
LOG_DIR="$HOME/.claude/logs"
mkdir -p "$LOG_DIR/sessions"

TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%S.000Z")
SESSION_ID=$(echo "$INPUT" | jq -r '.session_id // empty')
CWD=$(echo "$INPUT" | jq -r '.cwd // empty')
TRANSCRIPT=$(echo "$INPUT" | jq -r '.transcript_path // empty')
PERM=$(echo "$INPUT" | jq -r '.permission_mode // empty')

[ -z "$SESSION_ID" ] && exit 0

jq -n -c \
  --arg event "session_start" \
  --arg ts "$TIMESTAMP" \
  --arg sid "$SESSION_ID" \
  --arg cwd "$CWD" \
  --arg transcript "$TRANSCRIPT" \
  --arg perm "$PERM" \
  '{event:$event,timestamp:$ts,session_id:$sid,cwd:$cwd,transcript_path:$transcript,permission_mode:$perm}' \
  >> "$LOG_DIR/index.jsonl"

exit 0
