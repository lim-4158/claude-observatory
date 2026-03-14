#!/usr/bin/env bash
set -euo pipefail

INPUT=$(cat)
LOG_DIR="$HOME/.claude/logs"

SESSION_ID=$(echo "$INPUT" | jq -r '.session_id // empty')
AGENT_ID=$(echo "$INPUT" | jq -r '.agent_id // empty')

[ -z "$SESSION_ID" ] || [ -z "$AGENT_ID" ] && exit 0

TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%S.000Z")

# Calculate duration
DURATION_MS="null"
TIMING_FILE="$LOG_DIR/.timing/agent_$AGENT_ID"
if [ -f "$TIMING_FILE" ]; then
  START_MS=$(cat "$TIMING_FILE")
  NOW_MS=$(python3 -c "import time; print(int(time.time()*1000))")
  DURATION_MS=$((NOW_MS - START_MS))
  rm -f "$TIMING_FILE"
fi

jq -n -c \
  --arg event "subagent_stop" \
  --arg ts "$TIMESTAMP" \
  --arg sid "$SESSION_ID" \
  --arg aid "$AGENT_ID" \
  --argjson at "$(echo "$INPUT" | jq '.agent_type // null')" \
  --argjson dur "$DURATION_MS" \
  '{event:$event,timestamp:$ts,session_id:$sid,agent_id:$aid,agent_type:$at,duration_ms:$dur}' \
  >> "$LOG_DIR/sessions/$SESSION_ID.jsonl"

exit 0
