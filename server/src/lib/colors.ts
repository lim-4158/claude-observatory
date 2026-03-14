export const TOOL_COLORS: Record<string, string> = {
  Bash: '#22c55e',
  Read: '#3b82f6',
  Write: '#f97316',
  Edit: '#eab308',
  Grep: '#8b5cf6',
  Glob: '#14b8a6',
  Agent: '#ef4444',
  WebSearch: '#f43f5e',
  WebFetch: '#ec4899',
  Skill: '#6366f1',
  TaskCreate: '#a855f7',
  TaskUpdate: '#a855f7',
  ToolSearch: '#64748b',
};

export function getToolColor(toolName: string): string {
  if (TOOL_COLORS[toolName]) return TOOL_COLORS[toolName];
  if (toolName.startsWith('mcp__')) return '#94a3b8';
  // Hash-based fallback
  let hash = 0;
  for (let i = 0; i < toolName.length; i++) {
    hash = toolName.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash) % 360;
  return `hsl(${hue}, 60%, 55%)`;
}
