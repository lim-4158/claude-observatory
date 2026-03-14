import type { ToolStartEvent, ToolEndEvent } from '../../api/types';
import { getToolColor } from '../../lib/colors';
import { formatTimestamp, formatDuration } from '../../lib/formatters';

interface PairedEvent {
  start: ToolStartEvent;
  end: ToolEndEvent | null;
}

export function EventDetail({ event, onClose }: { event: PairedEvent; onClose: () => void }) {
  const color = getToolColor(event.start.tool_name);
  const toolName = event.start.tool_name;
  const input = event.start.input_summary as Record<string, unknown>;
  const duration = event.end?.duration_ms;

  return (
    <div className="border-t border-zinc-800 bg-zinc-950 p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
          <span className="text-sm font-semibold text-zinc-100">{toolName}</span>
          {input.file_path && (
            <span className="text-xs text-zinc-400 font-mono">{String(input.file_path)}</span>
          )}
        </div>
        <button onClick={onClose} className="text-zinc-500 hover:text-zinc-300 text-sm">Close</button>
      </div>

      {/* Edit tool: show diff */}
      {toolName === 'Edit' && input.old_string && input.new_string ? (
        <div className="space-y-2">
          <div>
            <h4 className="text-xs font-semibold text-red-400 uppercase tracking-wider mb-1">Removed</h4>
            <pre className="text-xs text-red-300 bg-red-950/40 border border-red-900/30 rounded-lg p-3 overflow-auto max-h-48 font-mono whitespace-pre-wrap">
              {String(input.old_string)}
            </pre>
          </div>
          <div>
            <h4 className="text-xs font-semibold text-green-400 uppercase tracking-wider mb-1">Added</h4>
            <pre className="text-xs text-green-300 bg-green-950/40 border border-green-900/30 rounded-lg p-3 overflow-auto max-h-48 font-mono whitespace-pre-wrap">
              {String(input.new_string)}
            </pre>
          </div>
          {input.replace_all && (
            <span className="text-xs text-amber-400 bg-amber-950/30 px-2 py-0.5 rounded">replace_all</span>
          )}
        </div>
      ) : toolName === 'Write' && input.content_preview ? (
        /* Write tool: show content preview */
        <div>
          <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1">
            Content Written
            {input.content_length && (
              <span className="text-zinc-600 font-normal ml-2">({Number(input.content_length).toLocaleString()} chars)</span>
            )}
          </h4>
          <pre className="text-xs text-zinc-300 bg-zinc-900 rounded-lg p-3 overflow-auto max-h-64 font-mono whitespace-pre-wrap">
            {String(input.content_preview)}
            {Number(input.content_length) > 500 && (
              <span className="text-zinc-600">... (truncated)</span>
            )}
          </pre>
        </div>
      ) : (
        /* Default: show input + response side by side */
        <div className="grid grid-cols-2 gap-4">
          <div>
            <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Input</h4>
            <pre className="text-xs text-zinc-300 bg-zinc-900 rounded-lg p-3 overflow-auto max-h-64 font-mono whitespace-pre-wrap">
              {JSON.stringify(input, null, 2)}
            </pre>
          </div>
          <div>
            <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Response</h4>
            {event.end ? (
              <pre className="text-xs text-zinc-300 bg-zinc-900 rounded-lg p-3 overflow-auto max-h-64 font-mono whitespace-pre-wrap">
                {JSON.stringify(event.end.response_summary, null, 2)}
              </pre>
            ) : (
              <div className="text-xs text-amber-500 bg-zinc-900 rounded-lg p-3">Still running...</div>
            )}
          </div>
        </div>
      )}

      <div className="flex gap-4 mt-3 text-xs text-zinc-500">
        <span>Started: {formatTimestamp(event.start.timestamp)}</span>
        {event.end && duration !== -1 && <span>Duration: {formatDuration(duration ?? null)}</span>}
        {event.start.agent_id && <span>Agent: {event.start.agent_type || event.start.agent_id}</span>}
      </div>
    </div>
  );
}
