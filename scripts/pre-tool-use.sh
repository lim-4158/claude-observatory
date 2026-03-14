#!/usr/bin/env bash
set -euo pipefail

INPUT=$(cat)
LOG_DIR="$HOME/.claude/logs"
mkdir -p "$LOG_DIR/sessions" "$LOG_DIR/.timing"

SESSION_ID=$(echo "$INPUT" | jq -r '.session_id // empty')
TOOL_USE_ID=$(echo "$INPUT" | jq -r '.tool_use_id // empty')

[ -z "$SESSION_ID" ] || [ -z "$TOOL_USE_ID" ] && exit 0

TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%S.000Z")
TOOL_NAME=$(echo "$INPUT" | jq -r '.tool_name // empty')
CWD=$(echo "$INPUT" | jq -r '.cwd // empty')

# Build truncated input summary based on tool type
INPUT_SUMMARY=$(echo "$INPUT" | jq -c '
  if .tool_name == "Read" then
    .tool_input | {file_path, offset, limit}
  elif .tool_name == "Bash" then
    .tool_input | {command: (.command // "" | .[0:500]), description}
  elif .tool_name == "Write" then
    .tool_input | {file_path, content_length: (.content // "" | length), content_preview: (.content // "" | .[0:500])}
  elif .tool_name == "Edit" then
    .tool_input | {file_path, old_string: (.old_string // "" | .[0:500]), new_string: (.new_string // "" | .[0:500]), replace_all}
  elif .tool_name == "Grep" then
    .tool_input | {pattern, path, glob, output_mode}
  elif .tool_name == "Glob" then
    .tool_input | {pattern, path}
  elif .tool_name == "Agent" then
    .tool_input | {prompt: (.prompt // "" | .[0:200]), subagent_type, description}
  elif .tool_name == "Skill" then
    .tool_input | {skill, args}
  elif .tool_name == "WebSearch" then
    .tool_input | {query}
  elif .tool_name == "WebFetch" then
    .tool_input | {url, prompt: (.prompt // "" | .[0:200])}
  else
    .tool_input | to_entries | map(
      if .value | type == "string" and length > 500 then .value = .value[0:500] + "..."
      else . end
    ) | from_entries
  end
')

# Only write timing file for slow tools (Bash, Agent, WebSearch, WebFetch, MCP)
SLOW_TOOLS="Bash Agent WebSearch WebFetch"
IS_MCP=$(echo "$TOOL_NAME" | grep -c "^mcp__" || true)
IS_SLOW=0
for t in $SLOW_TOOLS; do [ "$TOOL_NAME" = "$t" ] && IS_SLOW=1; done
[ "$IS_MCP" -gt 0 ] && IS_SLOW=1

if [ "$IS_SLOW" -eq 1 ]; then
  EPOCH_MS=$(python3 -c "import time; print(int(time.time()*1000))")
  echo "$EPOCH_MS" > "$LOG_DIR/.timing/$TOOL_USE_ID"
fi

# Append event
jq -n -c \
  --arg event "tool_start" \
  --arg ts "$TIMESTAMP" \
  --arg sid "$SESSION_ID" \
  --arg tuid "$TOOL_USE_ID" \
  --arg tn "$TOOL_NAME" \
  --argjson is "$INPUT_SUMMARY" \
  --argjson aid "$(echo "$INPUT" | jq '.agent_id // null')" \
  --argjson at "$(echo "$INPUT" | jq '.agent_type // null')" \
  --arg cwd "$CWD" \
  '{event:$event,timestamp:$ts,session_id:$sid,tool_use_id:$tuid,tool_name:$tn,input_summary:$is,agent_id:$aid,agent_type:$at,cwd:$cwd}' \
  >> "$LOG_DIR/sessions/$SESSION_ID.jsonl"

exit 0
