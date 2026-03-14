import { useState, useEffect } from 'react';

const API = 'http://localhost:49737';

export interface ToolStats {
  session_count: number;
  total_tool_calls: number;
  tool_counts: Record<string, number>;
  tool_durations: Record<string, number>;
}

export function useToolStats() {
  const [stats, setStats] = useState<ToolStats | null>(null);

  useEffect(() => {
    fetch(`${API}/api/stats`)
      .then(r => r.json())
      .then(setStats)
      .catch(() => {});
  }, []);

  return stats;
}
