import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import type { SessionEvent } from '../../api/types';
import { getToolColor } from '../../lib/colors';
import { formatDuration } from '../../lib/formatters';

export function ToolBreakdown({ events }: { events: SessionEvent[] }) {
  const toolCounts: Record<string, number> = {};
  const toolDurations: Record<string, number> = {};

  for (const e of events) {
    if (e.event === 'tool_start') {
      toolCounts[e.tool_name] = (toolCounts[e.tool_name] || 0) + 1;
    }
    if (e.event === 'tool_end' && e.duration_ms !== null) {
      toolDurations[e.tool_name] = (toolDurations[e.tool_name] || 0) + e.duration_ms;
    }
  }

  const countData = Object.entries(toolCounts)
    .map(([name, value]) => ({ name, value, color: getToolColor(name) }))
    .sort((a, b) => b.value - a.value);

  const durationData = Object.entries(toolDurations)
    .map(([name, value]) => ({ name, value, color: getToolColor(name) }))
    .sort((a, b) => b.value - a.value);

  if (countData.length === 0) {
    return <div className="text-zinc-500 text-sm p-4">No tool calls yet</div>;
  }

  return (
    <div className="p-4 space-y-6">
      <div>
        <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-4">Tool Usage</h3>
        <div className="flex gap-6">
          <div className="w-48 h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={countData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={35} outerRadius={70} strokeWidth={0}>
                  {countData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px', fontSize: '12px' }}
                  itemStyle={{ color: '#d4d4d8' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-col gap-1.5 justify-center">
            {countData.map(d => (
              <div key={d.name} className="flex items-center gap-2 text-xs">
                <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: d.color }} />
                <span className="text-zinc-300 w-20">{d.name}</span>
                <span className="text-zinc-500 font-mono">{d.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div>
        <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-4">Time Per Tool</h3>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={durationData} layout="vertical" margin={{ left: 60, right: 20 }}>
              <XAxis type="number" tick={{ fill: '#71717a', fontSize: 11 }} tickFormatter={(v) => formatDuration(v)} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#a1a1aa', fontSize: 12 }} width={55} />
              <Tooltip
                contentStyle={{ background: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px', fontSize: '12px' }}
                formatter={(value: number) => [formatDuration(value), 'Total']}
              />
              <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                {durationData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
