export interface SessionIndexEntry {
  event: 'session_start' | 'session_end';
  timestamp: string;
  session_id: string;
  cwd?: string;
  transcript_path?: string;
  permission_mode?: string;
}

export interface ToolStartEvent {
  event: 'tool_start';
  timestamp: string;
  session_id: string;
  tool_use_id: string;
  tool_name: string;
  input_summary: Record<string, unknown>;
  agent_id: string | null;
  agent_type: string | null;
  cwd: string;
}

export interface ToolEndEvent {
  event: 'tool_end';
  timestamp: string;
  session_id: string;
  tool_use_id: string;
  tool_name: string;
  duration_ms: number | null;
  response_summary: Record<string, unknown>;
  agent_id: string | null;
  agent_type: string | null;
}

export interface SubagentStartEvent {
  event: 'subagent_start';
  timestamp: string;
  session_id: string;
  agent_id: string;
  agent_type: string | null;
}

export interface SubagentStopEvent {
  event: 'subagent_stop';
  timestamp: string;
  session_id: string;
  agent_id: string;
  agent_type: string | null;
  duration_ms: number | null;
}

export type SessionEvent = ToolStartEvent | ToolEndEvent | SubagentStartEvent | SubagentStopEvent;

export interface SessionSummary {
  session_id: string;
  cwd: string;
  started_at: string;
  ended_at: string | null;
  tool_count: number;
  subagent_count: number;
  slug: string;
  first_message: string;
}
