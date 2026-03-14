import { useState } from 'react';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { Timeline } from './components/timeline/Timeline';
import { ToolBreakdown } from './components/breakdown/ToolBreakdown';
import { AgentHierarchy } from './components/breakdown/AgentHierarchy';
import { useSessionList } from './hooks/useSessionList';
import { useSessionEvents } from './hooks/useSessionEvents';
import { useToolStats } from './hooks/useToolStats';

type Tab = 'timeline' | 'breakdown' | 'agents';

export default function App() {
  const { sessions, loading } = useSessionList();
  const stats = useToolStats();
  const [selectedSession, setSelectedSession] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('timeline');
  const { events } = useSessionEvents(selectedSession);

  return (
    <div className="h-screen flex flex-col bg-zinc-950 text-zinc-100">
      <Header stats={stats} />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          sessions={sessions}
          selectedId={selectedSession}
          onSelect={setSelectedSession}
          loading={loading}
        />
        <main className="flex-1 flex flex-col overflow-hidden">
          {selectedSession ? (
            <>
              {/* Tab bar */}
              <div className="border-b border-zinc-800 px-4 flex gap-1">
                {(['timeline', 'breakdown', 'agents'] as Tab[]).map(t => (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                      tab === t
                        ? 'border-violet-500 text-zinc-100'
                        : 'border-transparent text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    {t === 'timeline' ? 'Timeline' : t === 'breakdown' ? 'Tool Breakdown' : 'Agents'}
                  </button>
                ))}
                <div className="ml-auto flex items-center text-xs text-zinc-500 pr-2">
                  {events.length} events
                </div>
              </div>

              {/* Tab content */}
              <div className="flex-1 overflow-y-auto">
                {tab === 'timeline' && <Timeline events={events} />}
                {tab === 'breakdown' && <ToolBreakdown events={events} />}
                {tab === 'agents' && <AgentHierarchy events={events} />}
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <div className="text-zinc-600 text-4xl mb-3">{ }</div>
                <p className="text-zinc-500 text-sm">Select a session to view tool usage</p>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
