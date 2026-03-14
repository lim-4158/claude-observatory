import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { watch } from 'chokidar';
import type { SessionIndexEntry, SessionEvent, SessionSummary } from './types.js';

const LOG_DIR = path.join(process.env.HOME!, '.claude', 'logs');
const INDEX_FILE = path.join(LOG_DIR, 'index.jsonl');
const SESSIONS_DIR = path.join(LOG_DIR, 'sessions');

const app = express();
app.use(cors());

function parseJsonl<T>(filePath: string): T[] {
  if (!fs.existsSync(filePath)) return [];
  const content = fs.readFileSync(filePath, 'utf-8').trim();
  if (!content) return [];
  return content.split('\n').map(line => {
    try { return JSON.parse(line) as T; }
    catch { return null; }
  }).filter((x): x is T => x !== null);
}

// Extract slug and first user message from a Claude Code transcript file
function getSessionMeta(transcriptPath: string): { slug: string; firstMessage: string } {
  const result = { slug: '', firstMessage: '' };
  if (!transcriptPath || !fs.existsSync(transcriptPath)) return result;

  try {
    const content = fs.readFileSync(transcriptPath, 'utf-8');
    const lines = content.split('\n');

    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const entry = JSON.parse(line);
        // Extract slug from any entry that has it
        if (entry.slug && !result.slug) {
          result.slug = entry.slug;
        }
        // Extract first user message as description
        if (entry.type === 'user' && !result.firstMessage) {
          const msg = entry.message?.content;
          if (typeof msg === 'string' && msg.trim()) {
            result.firstMessage = msg.slice(0, 120);
          }
        }
        // Stop once we have both
        if (result.slug && result.firstMessage) break;
      } catch { /* skip malformed */ }
    }
  } catch { /* file read error */ }

  return result;
}

// GET /api/sessions — list all sessions with summaries
app.get('/api/sessions', (_req, res) => {
  const entries = parseJsonl<SessionIndexEntry>(INDEX_FILE);
  const sessionsMap = new Map<string, SessionSummary>();

  const transcriptPaths = new Map<string, string>();

  for (const entry of entries) {
    if (entry.event === 'session_start') {
      sessionsMap.set(entry.session_id, {
        session_id: entry.session_id,
        cwd: entry.cwd || '',
        started_at: entry.timestamp,
        ended_at: null,
        tool_count: 0,
        subagent_count: 0,
        slug: '',
        first_message: '',
      });
      if (entry.transcript_path) {
        transcriptPaths.set(entry.session_id, entry.transcript_path);
      }
    } else if (entry.event === 'session_end') {
      const session = sessionsMap.get(entry.session_id);
      if (session) session.ended_at = entry.timestamp;
    }
  }

  // Enrich with tool/subagent counts and transcript metadata
  for (const [sid, summary] of sessionsMap) {
    const sessionFile = path.join(SESSIONS_DIR, `${sid}.jsonl`);
    if (fs.existsSync(sessionFile)) {
      const events = parseJsonl<SessionEvent>(sessionFile);
      summary.tool_count = events.filter(e => e.event === 'tool_start').length;
      summary.subagent_count = events.filter(e => e.event === 'subagent_start').length;
    }
    const tp = transcriptPaths.get(sid);
    if (tp) {
      const meta = getSessionMeta(tp);
      summary.slug = meta.slug;
      summary.first_message = meta.firstMessage;
    }
  }

  const sessions = Array.from(sessionsMap.values()).sort(
    (a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime()
  );

  res.json(sessions);
});

// GET /api/sessions/:id/events — all events for a session
app.get('/api/sessions/:id/events', (req, res) => {
  const sessionFile = path.join(SESSIONS_DIR, `${req.params.id}.jsonl`);
  const events = parseJsonl<SessionEvent>(sessionFile);
  res.json(events);
});

// GET /api/sessions/:id/events/stream — SSE for live tailing
app.get('/api/sessions/:id/events/stream', (req, res) => {
  const sessionFile = path.join(SESSIONS_DIR, `${req.params.id}.jsonl`);

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });

  // Send existing events first
  const existing = parseJsonl<SessionEvent>(sessionFile);
  for (const event of existing) {
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  }

  // Watch for new events
  let lastSize = fs.existsSync(sessionFile) ? fs.statSync(sessionFile).size : 0;
  const watcher = watch(sessionFile, { persistent: true });

  watcher.on('change', () => {
    const stat = fs.statSync(sessionFile);
    if (stat.size > lastSize) {
      const fd = fs.openSync(sessionFile, 'r');
      const buffer = Buffer.alloc(stat.size - lastSize);
      fs.readSync(fd, buffer, 0, buffer.length, lastSize);
      fs.closeSync(fd);
      lastSize = stat.size;

      const newLines = buffer.toString('utf-8').trim().split('\n');
      for (const line of newLines) {
        try {
          const event = JSON.parse(line);
          res.write(`data: ${JSON.stringify(event)}\n\n`);
        } catch { /* skip malformed */ }
      }
    }
  });

  req.on('close', () => {
    watcher.close();
  });
});

// GET /api/stats — aggregated stats across all sessions
app.get('/api/stats', (_req, res) => {
  const entries = parseJsonl<SessionIndexEntry>(INDEX_FILE);
  const sessionCount = new Set(entries.filter(e => e.event === 'session_start').map(e => e.session_id)).size;

  const toolCounts: Record<string, number> = {};
  const toolDurations: Record<string, number> = {};
  let totalToolCalls = 0;

  const sessionFiles = fs.existsSync(SESSIONS_DIR) ? fs.readdirSync(SESSIONS_DIR) : [];
  for (const file of sessionFiles) {
    const events = parseJsonl<SessionEvent>(path.join(SESSIONS_DIR, file));
    for (const event of events) {
      if (event.event === 'tool_start') {
        totalToolCalls++;
        toolCounts[event.tool_name] = (toolCounts[event.tool_name] || 0) + 1;
      }
      if (event.event === 'tool_end' && event.duration_ms !== null) {
        toolDurations[event.tool_name] = (toolDurations[event.tool_name] || 0) + event.duration_ms;
      }
    }
  }

  res.json({
    session_count: sessionCount,
    total_tool_calls: totalToolCalls,
    tool_counts: toolCounts,
    tool_durations: toolDurations,
  });
});

const PORT = 49737;
app.listen(PORT, () => {
  console.log(`Observability API running on http://localhost:${PORT}`);
});
