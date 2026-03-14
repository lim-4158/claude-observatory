# Claude Observatory

Observability plugin for Claude Code. Tracks every tool call, subagent invocation, and session lifecycle — then visualizes it in an interactive dashboard.

## What it does

- **Hooks** log every tool call (input, output, duration) and agent lifecycle to `~/.claude/logs/`
- **Dashboard** renders sessions as interactive timelines with tool filtering, diff views, and agent tree visualization

## Install

```bash
# Add as a plugin from GitHub
/plugin marketplace add lim-4158/claude-observatory
```

Or test locally:

```bash
claude --plugin-dir /path/to/claude-observatory
```

## Usage

```
/claude-observatory:observe
```

Opens the dashboard at `http://localhost:49738` with a 30-minute auto-shutdown.

## What gets logged

| Hook | Data |
|------|------|
| SessionStart/End | session_id, cwd, timestamp |
| PreToolUse | tool_name, truncated input, agent context |
| PostToolUse | tool_name, truncated response, duration |
| SubagentStart/Stop | agent_id, agent_type, duration |

Logs are stored as JSONL in `~/.claude/logs/sessions/{session_id}.jsonl`.

## Dashboard features

- **Timeline** — chronological tool calls with List/Tree toggle
- **Tree view** — expand Agent calls to see subagent tool calls nested inside
- **Tool filter** — click chips to hide/show specific tool types
- **Inline diffs** — Edit tools show red/green diff, Write tools show content preview
- **Tool Breakdown** — pie chart + bar chart of tool usage and time
- **Agent Hierarchy** — flat overview of all agents and their tool counts

## Requirements

- `jq` (for hook scripts)
- `python3` (for millisecond timestamps)
- Node.js (for the dashboard server)

## Ports

- API: `49737`
- Dashboard: `49738`
