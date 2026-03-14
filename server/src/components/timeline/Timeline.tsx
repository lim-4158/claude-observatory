import type { SessionEvent, ToolStartEvent, ToolEndEvent } from '../../api/types';
import { getToolColor } from '../../lib/colors';
import { formatTimestamp, formatDuration } from '../../lib/formatters';
import { useState } from 'react';
import { EventDetail } from '../detail/EventDetail';

export interface PairedEvent {
  start: ToolStartEvent;
  end: ToolEndEvent | null;
}

type ViewMode = 'list' | 'tree';

interface TimelineProps {
  events: SessionEvent[];
}

export function Timeline({ events }: TimelineProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hiddenTools, setHiddenTools] = useState<Set<string>>(new Set());
  const [viewMode, setViewMode] = useState<ViewMode>('list');

  // Two-pass pairing
  const startMap = new Map<string, ToolStartEvent>();
  const endMap = new Map<string, ToolEndEvent>();
  for (const e of events) {
    if (e.event === 'tool_start') startMap.set(e.tool_use_id, e);
    else if (e.event === 'tool_end') endMap.set(e.tool_use_id, e);
  }

  const allIds = new Set([...startMap.keys(), ...endMap.keys()]);
  const paired: PairedEvent[] = [];
  for (const id of allIds) {
    const start = startMap.get(id);
    if (start) paired.push({ start, end: endMap.get(id) || null });
  }
  paired.sort((a, b) => new Date(a.start.timestamp).getTime() - new Date(b.start.timestamp).getTime());

  // Agent metadata
  const agentTypes = new Map<string, string>();
  for (const e of events) {
    if (e.event === 'subagent_start' && e.agent_type) {
      agentTypes.set(e.agent_id, e.agent_type);
    }
  }

  // Filter chips data
  const toolNames = Array.from(new Set(paired.map(p => p.start.tool_name))).sort();
  const toggleTool = (name: string) => {
    setHiddenTools(prev => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };
  const filtered = paired.filter(p => !hiddenTools.has(p.start.tool_name));

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-4">
        {/* Header: view toggle + filter chips */}
        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Timeline</h3>

          {/* View mode toggle */}
          <div className="flex bg-zinc-900 rounded-md p-0.5">
            {(['list', 'tree'] as ViewMode[]).map(v => (
              <button
                key={v}
                onClick={() => setViewMode(v)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                  viewMode === v ? 'bg-zinc-700 text-zinc-200' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {v === 'list' ? 'List' : 'Tree'}
              </button>
            ))}
          </div>

          {/* Filter chips */}
          <div className="flex gap-1.5 flex-wrap">
            {toolNames.map(name => {
              const color = getToolColor(name);
              const isHidden = hiddenTools.has(name);
              const count = paired.filter(p => p.start.tool_name === name).length;
              return (
                <button
                  key={name}
                  onClick={() => toggleTool(name)}
                  className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium transition-all ${
                    isHidden ? 'bg-zinc-900 text-zinc-600 opacity-50' : 'bg-zinc-800 text-zinc-300'
                  }`}
                >
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: isHidden ? '#52525b' : color }} />
                  {name}
                  <span className="text-zinc-500">{count}</span>
                </button>
              );
            })}
          </div>
          {hiddenTools.size > 0 && (
            <button onClick={() => setHiddenTools(new Set())} className="text-xs text-zinc-500 hover:text-zinc-300 ml-1">
              Show all
            </button>
          )}
        </div>

        {viewMode === 'list' ? (
          <ListView
            events={events}
            filtered={filtered}
            agentTypes={agentTypes}
            selectedId={selectedId}
            setSelectedId={setSelectedId}
          />
        ) : (
          <TreeView
            events={events}
            paired={paired}
            filtered={filtered}
            endMap={endMap}
            agentTypes={agentTypes}
            hiddenTools={hiddenTools}
            selectedId={selectedId}
            setSelectedId={setSelectedId}
          />
        )}
      </div>
    </div>
  );
}

// ─── List View (original flat chronological grouped by agent) ───

function ListView({
  events, filtered, agentTypes, selectedId, setSelectedId,
}: {
  events: SessionEvent[];
  filtered: PairedEvent[];
  agentTypes: Map<string, string>;
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
}) {
  const agents = new Set<string>();
  agents.add('main');
  for (const e of events) {
    if (e.event === 'subagent_start') agents.add(e.agent_id);
  }
  const agentList = Array.from(agents);

  return (
    <>
      {agentList.map(agentId => {
        const agentEvents = filtered.filter(p => {
          const aid = p.start.agent_id;
          return agentId === 'main' ? !aid : aid === agentId;
        });
        if (agentEvents.length === 0) return null;

        return (
          <div key={agentId} className="mb-6">
            <div className="flex items-center gap-2 mb-2">
              <div className={`w-2 h-2 rounded-full ${agentId === 'main' ? 'bg-zinc-400' : 'bg-red-400'}`} />
              <span className="text-xs font-medium text-zinc-400">
                {agentId === 'main' ? 'Main Agent' : `${agentTypes.get(agentId) || 'Agent'} (${agentId.slice(0, 8)})`}
              </span>
            </div>
            <div className="space-y-1 ml-4 border-l border-zinc-800 pl-4">
              {agentEvents.map(p => (
                <ToolRow key={p.start.tool_use_id} p={p} selectedId={selectedId} setSelectedId={setSelectedId} />
              ))}
            </div>
          </div>
        );
      })}
    </>
  );
}

// ─── Tree View (main agent perspective, subagent calls nested) ───

function TreeView({
  events, paired, filtered, endMap, agentTypes, hiddenTools, selectedId, setSelectedId,
}: {
  events: SessionEvent[];
  paired: PairedEvent[];
  filtered: PairedEvent[];
  endMap: Map<string, ToolEndEvent>;
  agentTypes: Map<string, string>;
  hiddenTools: Set<string>;
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
}) {
  // Map each subagent to the Agent tool call that spawned it (by timestamp proximity)
  const subagentStarts = events.filter(e => e.event === 'subagent_start');
  const agentToolToSubagent = new Map<string, string>(); // tool_use_id → agent_id

  const mainAgentCalls = filtered.filter(p => !p.start.agent_id && p.start.tool_name === 'Agent');
  for (const call of mainAgentCalls) {
    const callTime = new Date(call.start.timestamp).getTime();
    // Find closest subagent_start within 2s
    let bestMatch: string | null = null;
    let bestDiff = Infinity;
    for (const sa of subagentStarts) {
      if (sa.event !== 'subagent_start') continue;
      const diff = Math.abs(new Date(sa.timestamp).getTime() - callTime);
      if (diff < 2000 && diff < bestDiff) {
        bestDiff = diff;
        bestMatch = sa.agent_id;
      }
    }
    if (bestMatch) {
      agentToolToSubagent.set(call.start.tool_use_id, bestMatch);
    }
  }

  // Main agent tool calls only (no agent_id = main agent)
  const mainCalls = filtered.filter(p => !p.start.agent_id);

  // For each subagent, get its filtered tool calls
  const getSubagentCalls = (agentId: string) => {
    return paired
      .filter(p => p.start.agent_id === agentId && !hiddenTools.has(p.start.tool_name))
      .sort((a, b) => new Date(a.start.timestamp).getTime() - new Date(b.start.timestamp).getTime());
  };

  // Subagent duration from stop event
  const getSubagentDuration = (agentId: string): number | null => {
    const stop = events.find(e => e.event === 'subagent_stop' && e.agent_id === agentId);
    return stop?.event === 'subagent_stop' ? stop.duration_ms : null;
  };

  return (
    <div className="space-y-1">
      {mainCalls.map(p => {
        const subagentId = agentToolToSubagent.get(p.start.tool_use_id);

        if (p.start.tool_name === 'Agent' && subagentId) {
          // This is an Agent call with a linked subagent → render as expandable node
          return (
            <AgentTreeNode
              key={p.start.tool_use_id}
              agentCall={p}
              subagentId={subagentId}
              agentType={agentTypes.get(subagentId) || 'Agent'}
              childCalls={getSubagentCalls(subagentId)}
              duration={getSubagentDuration(subagentId)}
              selectedId={selectedId}
              setSelectedId={setSelectedId}
            />
          );
        }

        // Regular tool call
        return <ToolRow key={p.start.tool_use_id} p={p} selectedId={selectedId} setSelectedId={setSelectedId} />;
      })}
    </div>
  );
}

function AgentTreeNode({
  agentCall, subagentId, agentType, childCalls, duration, selectedId, setSelectedId,
}: {
  agentCall: PairedEvent;
  subagentId: string;
  agentType: string;
  childCalls: PairedEvent[];
  duration: number | null;
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const color = getToolColor('Agent');
  const input = agentCall.start.input_summary as Record<string, unknown>;
  const description = String(input.description || input.prompt || '').slice(0, 80);

  return (
    <div>
      {/* Agent call header — clickable to expand/collapse */}
      <button
        onClick={() => setExpanded(!expanded)}
        className={`w-full text-left flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
          expanded ? 'bg-zinc-800/60' : 'hover:bg-zinc-900'
        }`}
      >
        <span className="text-zinc-500 text-xs w-4 flex-shrink-0">{expanded ? '▾' : '▸'}</span>
        <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
        <span className="text-xs text-zinc-500 font-mono w-16 flex-shrink-0">
          {formatTimestamp(agentCall.start.timestamp)}
        </span>
        <span className="text-sm text-red-400 font-medium flex-shrink-0">
          {agentType}
        </span>
        <span className="text-xs text-zinc-500 truncate flex-1">
          {description}
        </span>
        <span className="text-xs text-zinc-600 flex-shrink-0 mr-2">
          {childCalls.length} calls
        </span>
        <span className="text-xs text-zinc-500 font-mono w-16 text-right flex-shrink-0">
          {duration !== null && duration > 0 ? formatDuration(duration) : (
            agentCall.end
              ? (agentCall.end.duration_ms === -1 ? '—' : formatDuration(agentCall.end.duration_ms))
              : <span className="text-amber-500 animate-pulse">running</span>
          )}
        </span>
      </button>

      {/* Expanded: subagent's tool calls nested underneath */}
      {expanded && (
        <div className="ml-8 border-l-2 border-red-900/30 pl-3 py-1 space-y-0.5">
          <div className="flex items-center gap-2 px-2 py-1 text-xs text-zinc-600">
            <div className="w-1.5 h-1.5 rounded-full bg-red-400" />
            <span>{agentType} Agent</span>
            <span className="font-mono">{subagentId.slice(0, 8)}</span>
            <span className="ml-auto">{childCalls.length} tool calls</span>
          </div>
          {childCalls.map(cp => (
            <ToolRow key={cp.start.tool_use_id} p={cp} selectedId={selectedId} setSelectedId={setSelectedId} indent />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Shared tool call row ───

function ToolRow({
  p, selectedId, setSelectedId, indent,
}: {
  p: PairedEvent;
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
  indent?: boolean;
}) {
  const color = getToolColor(p.start.tool_name);
  const duration = p.end?.duration_ms;
  const isActive = selectedId === p.start.tool_use_id;

  return (
    <div>
      <button
        onClick={() => setSelectedId(isActive ? null : p.start.tool_use_id)}
        className={`w-full text-left flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
          indent ? 'py-1.5' : ''
        } ${isActive ? 'bg-zinc-800' : 'hover:bg-zinc-900'}`}
      >
        <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
        <span className={`text-xs text-zinc-500 font-mono w-16 flex-shrink-0 ${indent ? 'text-zinc-600' : ''}`}>
          {formatTimestamp(p.start.timestamp)}
        </span>
        <span className={`text-sm font-medium w-20 flex-shrink-0 ${indent ? 'text-zinc-300' : 'text-zinc-200'}`}>
          {p.start.tool_name}
        </span>
        <span className="text-xs text-zinc-500 truncate flex-1">
          {getInputPreview(p.start)}
        </span>
        <span className="text-xs text-zinc-500 font-mono w-16 text-right flex-shrink-0">
          {p.end
            ? (duration === -1 ? '—' : formatDuration(duration ?? null))
            : <span className="text-amber-500 animate-pulse">running</span>
          }
        </span>
      </button>

      {isActive && (
        <div className={indent ? 'ml-3' : 'ml-5'}>
          <EventDetail event={p} onClose={() => setSelectedId(null)} />
        </div>
      )}
    </div>
  );
}

// ─── Helpers ───

function getInputPreview(start: ToolStartEvent): string {
  const s = start.input_summary as Record<string, unknown>;
  if (start.tool_name === 'Bash') return String(s.command || s.description || '');
  if (start.tool_name === 'Read') return String(s.file_path || '');
  if (start.tool_name === 'Write') return String(s.file_path || '');
  if (start.tool_name === 'Edit') return String(s.file_path || '');
  if (start.tool_name === 'Grep') return String(s.pattern || '');
  if (start.tool_name === 'Glob') return String(s.pattern || '');
  if (start.tool_name === 'Agent') return String(s.description || s.prompt || '');
  if (start.tool_name === 'Skill') return String(s.skill || '') + (s.args ? ` ${s.args}` : '');
  if (start.tool_name === 'WebSearch') return String(s.query || '');
  return JSON.stringify(s).slice(0, 80);
}
