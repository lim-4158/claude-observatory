import type { SessionEvent } from '../../api/types';
import { formatDuration } from '../../lib/formatters';

interface AgentNode {
  agent_id: string;
  agent_type: string;
  duration_ms: number | null;
  tool_count: number;
}

export function AgentHierarchy({ events }: { events: SessionEvent[] }) {
  const agents: AgentNode[] = [];
  const agentToolCounts = new Map<string, number>();

  // Count tools per agent
  for (const e of events) {
    if (e.event === 'tool_start') {
      const key = e.agent_id || 'main';
      agentToolCounts.set(key, (agentToolCounts.get(key) || 0) + 1);
    }
  }

  for (const e of events) {
    if (e.event === 'subagent_start') {
      const stop = events.find(
        s => s.event === 'subagent_stop' && s.agent_id === e.agent_id
      );
      agents.push({
        agent_id: e.agent_id,
        agent_type: e.agent_type || 'unknown',
        duration_ms: stop?.event === 'subagent_stop' ? stop.duration_ms : null,
        tool_count: agentToolCounts.get(e.agent_id) || 0,
      });
    }
  }

  const mainToolCount = agentToolCounts.get('main') || 0;

  return (
    <div className="p-4">
      <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-4">Agent Hierarchy</h3>

      <div className="space-y-2">
        {/* Main agent */}
        <div className="flex items-center gap-3 px-3 py-2 bg-zinc-900 rounded-lg">
          <div className="w-2 h-2 rounded-full bg-zinc-400" />
          <span className="text-sm text-zinc-200 font-medium">Main Agent</span>
          <span className="text-xs text-zinc-500 ml-auto">{mainToolCount} tools</span>
        </div>

        {/* Subagents */}
        {agents.map(a => (
          <div key={a.agent_id} className="flex items-center gap-3 px-3 py-2 bg-zinc-900 rounded-lg ml-6">
            <div className="w-2 h-2 rounded-full bg-red-400" />
            <span className="text-sm text-zinc-200">{a.agent_type}</span>
            <span className="text-xs text-zinc-500 font-mono">{a.agent_id.slice(0, 8)}</span>
            <span className="text-xs text-zinc-500 ml-auto">
              {a.tool_count} tools | {formatDuration(a.duration_ms)}
            </span>
          </div>
        ))}

        {agents.length === 0 && (
          <div className="text-xs text-zinc-500 ml-6 mt-2">No subagents in this session</div>
        )}
      </div>
    </div>
  );
}
