---
name: observe
description: Launch the Claude Code Observatory dashboard to visualize tool usage, agent hierarchy, and session timelines. Use when you want to inspect what tools an agent used during a session.
allowed-tools: Bash
disable-model-invocation: true
---

## Launch Observatory Dashboard

Start the observability web app (API server + Vite frontend) with a 30-minute auto-shutdown.

### Steps

1. Kill any existing observatory processes on ports 49737 and 49738
2. Install dependencies if needed (first run only)
3. Start both servers in the background with a 30-minute auto-kill
4. Report the URLs to the user

### Commands

```bash
# Clean up any existing instances
lsof -ti:49737 2>/dev/null | xargs kill -9 2>/dev/null
lsof -ti:49738 2>/dev/null | xargs kill -9 2>/dev/null

# Install deps if needed (first run)
cd ${CLAUDE_PLUGIN_ROOT}/server && [ -d node_modules ] || npm install

# Start servers
cd ${CLAUDE_PLUGIN_ROOT}/server && npm run dev > /tmp/observatory.log 2>&1 &
OBSERVATORY_PID=$!

# Auto-shutdown in 30 minutes
(sleep 1800 && kill $OBSERVATORY_PID 2>/dev/null) &

# Wait for servers to be ready
sleep 3
```

After running the commands, confirm both servers are responding, then tell the user:

- **Dashboard**: http://localhost:49738
- **API**: http://localhost:49737
- Auto-shutdown in 30 minutes
- To stop early: `lsof -ti:49737,49738 | xargs kill -9`
