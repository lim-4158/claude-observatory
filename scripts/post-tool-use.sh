#!/usr/bin/env bash
set -euo pipefail

INPUT=$(cat)
LOG_DIR="$HOME/.claude/logs"
mkdir -p "$LOG_DIR/sessions"

SESSION_ID=$(echo "$INPUT" | jq -r '.session_id // empty')
TOOL_USE_ID=$(echo "$INPUT" | jq -r '.tool_use_id // empty')

[ -z "$SESSION_ID" ] || [ -z "$TOOL_USE_ID" ] && exit 0

TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%S.000Z")
TOOL_NAME=$(echo "$INPUT" | jq -r '.tool_name // empty')

# Only calculate duration for slow tools
SLOW_TOOLS="Bash Agent WebSearch WebFetch"
IS_MCP=$(echo "$TOOL_NAME" | grep -c "^mcp__" || true)
IS_SLOW=0
for t in $SLOW_TOOLS; do [ "$TOOL_NAME" = "$t" ] && IS_SLOW=1; done
[ "$IS_MCP" -gt 0 ] && IS_SLOW=1

DURATION_MS="-1"  # -1 = fast tool, not tracked
if [ "$IS_SLOW" -eq 1 ]; then
  DURATION_MS="null"
  TIMING_FILE="$LOG_DIR/.timing/$TOOL_USE_ID"
  if [ -f "$TIMING_FILE" ]; then
    START_MS=$(cat "$TIMING_FILE")
    NOW_MS=$(python3 -c "import time; print(int(time.time()*1000))")
    DURATION_MS=$((NOW_MS - START_MS))
    rm -f "$TIMING_FILE"
  fi
fi

# Build truncated response summary based on tool type
RESPONSE_SUMMARY=$(echo "$INPUT" | jq -c '
  .tool_response as $resp |
  if .tool_name == "Bash" then
    ($resp | if type == "object" then
      {exit_code: .exitCode, output_length: ((.stdout // "") | length), preview: ((.stdout // "") | .[0:500])}
    elif type == "string" then
      {output_length: (. | length), preview: (. | .[0:500])}
    else {raw_type: (. | type)} end)
  elif .tool_name == "Read" then
    ($resp | if type == "object" then
      {output_length: ((.content // (.output // "")) | length)}
    elif type == "string" then
      {output_length: (. | length)}
    else {raw_type: (. | type)} end)
  elif .tool_name == "Write" then
    ($resp | if type == "object" then {success: .success, file_path: .filePath}
    elif type == "string" then {preview: (. | .[0:200])}
    else {raw_type: (. | type)} end)
  elif .tool_name == "Edit" then
    ($resp | if type == "object" then {success: .success, replacements: .replacementsMade}
    elif type == "string" then {preview: (. | .[0:200])}
    else {raw_type: (. | type)} end)
  elif .tool_name == "Grep" then
    ($resp | if type == "string" then
      {output_length: (. | length), preview: (. | .[0:500])}
    elif type == "object" then
      {output_length: ((.output // "") | length), preview: ((.output // "") | .[0:500])}
    else {raw_type: (. | type)} end)
  elif .tool_name == "Glob" then
    ($resp | if type == "string" then
      {output_length: (. | length), preview: (. | .[0:500])}
    elif type == "object" then
      {output_length: ((.output // "") | length), preview: ((.output // "") | .[0:500])}
    else {raw_type: (. | type)} end)
  elif .tool_name == "Agent" then
    ($resp | if type == "string" then
      {output_length: (. | length), preview: (. | .[0:200])}
    elif type == "object" then
      {output_length: ((.output // "") | length), preview: ((.output // "") | .[0:200])}
    else {raw_type: (. | type)} end)
  elif .tool_name == "WebSearch" then
    ($resp | if type == "string" then
      {output_length: (. | length), preview: (. | .[0:300])}
    elif type == "object" then
      {output_length: ((.output // "") | length), preview: ((.output // "") | .[0:300])}
    else {raw_type: (. | type)} end)
  else
    ($resp | if type == "string" then
      {output_length: (. | length), preview: (. | .[0:200])}
    elif type == "object" then
      (to_entries | map(
        if .value | type == "string" and length > 200 then .value = .value[0:200] + "..."
        else . end
      ) | from_entries)
    else {raw_type: (. | type)} end)
  end
')

# Append event
jq -n -c \
  --arg event "tool_end" \
  --arg ts "$TIMESTAMP" \
  --arg sid "$SESSION_ID" \
  --arg tuid "$TOOL_USE_ID" \
  --arg tn "$TOOL_NAME" \
  --argjson dur "$DURATION_MS" \
  --argjson rs "$RESPONSE_SUMMARY" \
  --argjson aid "$(echo "$INPUT" | jq '.agent_id // null')" \
  --argjson at "$(echo "$INPUT" | jq '.agent_type // null')" \
  '{event:$event,timestamp:$ts,session_id:$sid,tool_use_id:$tuid,tool_name:$tn,duration_ms:$dur,response_summary:$rs,agent_id:$aid,agent_type:$at}' \
  >> "$LOG_DIR/sessions/$SESSION_ID.jsonl"

exit 0
