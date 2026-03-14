import { useState, useEffect } from 'react';
import type { SessionSummary } from '../api/types.js';

const API = 'http://localhost:49737';

export function useSessionList() {
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API}/api/sessions`)
      .then(r => r.json())
      .then(data => { setSessions(data); setLoading(false); })
      .catch(() => setLoading(false));

    const interval = setInterval(() => {
      fetch(`${API}/api/sessions`)
        .then(r => r.json())
        .then(setSessions)
        .catch(() => {});
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  return { sessions, loading };
}
