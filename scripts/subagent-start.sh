#!/usr/bin/env bash
set -euo pipefail

INPUT=$(cat)
LOG_DIR="$HOME/.claude/logs"
mkdir -p "$LOG_DIR/sessions" "$LOG_DIR/.timing"

SESSION_ID=$(echo "$INPUT" | jq -r '.session_id // empty')
AGENT_ID=$(echo "$INPUT" | jq -r '.agent_id // empty')

[ -z "$SESSION_ID" ] || [ -z "$AGENT_ID" ] && exit 0

TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%S.000Z")
EPOCH_MS=$(python3 -c "import time; print(int(time.time()*1000))")
AGENT_TYPE=$(echo "$INPUT" | jq -r '.agent_type // null')

# Save timing for duration calculation
echo "$EPOCH_MS" > "$LOG_DIR/.timing/agent_$AGENT_ID"

jq -n -c \
  --arg event "subagent_start" \
  --arg ts "$TIMESTAMP" \
  --arg sid "$SESSION_ID" \
  --arg aid "$AGENT_ID" \
  --argjson at "$(echo "$INPUT" | jq '.agent_type // null')" \
  '{event:$event,timestamp:$ts,session_id:$sid,agent_id:$aid,agent_type:$at}' \
  >> "$LOG_DIR/sessions/$SESSION_ID.jsonl"

exit 0
