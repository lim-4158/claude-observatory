import type { SessionSummary } from '../../api/types';
import { formatRelativeTime, shortenPath } from '../../lib/formatters';

interface SidebarProps {
  sessions: SessionSummary[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  loading: boolean;
}

function formatSlug(slug: string): string {
  return slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

function getSessionLabel(s: SessionSummary): string {
  if (s.slug) return formatSlug(s.slug);
  if (s.first_message) return s.first_message.slice(0, 50) + (s.first_message.length > 50 ? '...' : '');
  return shortenPath(s.cwd);
}

export function Sidebar({ sessions, selectedId, onSelect, loading }: SidebarProps) {
  return (
    <aside className="w-72 border-r border-zinc-800 bg-zinc-950 overflow-y-auto flex-shrink-0">
      <div className="p-4">
        <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">Sessions</h2>
        {loading && <div className="text-zinc-500 text-sm">Loading...</div>}
        <div className="space-y-1">
          {sessions.map(s => (
            <button
              key={s.session_id}
              onClick={() => onSelect(s.session_id)}
              className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors ${
                selectedId === s.session_id
                  ? 'bg-zinc-800 text-zinc-100'
                  : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
              }`}
            >
              <div className="text-sm font-medium truncate">{getSessionLabel(s)}</div>
              <div className="flex items-center gap-2 mt-1 text-xs text-zinc-500">
                <span>{formatRelativeTime(s.started_at)}</span>
                <span className="text-zinc-700">|</span>
                <span>{s.tool_count} tools</span>
                {s.subagent_count > 0 && (
                  <>
                    <span className="text-zinc-700">|</span>
                    <span>{s.subagent_count} agents</span>
                  </>
                )}
                {!s.ended_at && (
                  <span className="ml-auto flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                    <span className="text-green-500">live</span>
                  </span>
                )}
              </div>
              {selectedId === s.session_id && s.slug && (
                <div className="text-xs text-zinc-600 mt-1 truncate">{shortenPath(s.cwd)}</div>
              )}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
