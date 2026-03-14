import type { ToolStats } from '../../hooks/useToolStats';

export function Header({ stats }: { stats: ToolStats | null }) {
  return (
    <header className="border-b border-zinc-800 bg-zinc-950 px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white text-sm font-bold">O</div>
          <h1 className="text-lg font-semibold text-zinc-100">Claude Code Observatory</h1>
        </div>
        {stats && (
          <div className="flex gap-6 text-sm">
            <div className="text-zinc-400">
              Sessions <span className="text-zinc-100 font-medium ml-1">{stats.session_count}</span>
            </div>
            <div className="text-zinc-400">
              Tool Calls <span className="text-zinc-100 font-medium ml-1">{stats.total_tool_calls}</span>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
