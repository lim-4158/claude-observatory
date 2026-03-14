import { useState, useEffect, useRef } from 'react';
import type { SessionEvent } from '../api/types.js';

const API = 'http://localhost:49737';

export function useSessionEvents(sessionId: string | null) {
  const [events, setEvents] = useState<SessionEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    if (!sessionId) { setEvents([]); return; }

    setLoading(true);

    // Close previous SSE connection
    eventSourceRef.current?.close();

    // Use SSE for live tailing
    const es = new EventSource(`${API}/api/sessions/${sessionId}/events/stream`);
    eventSourceRef.current = es;

    const collected: SessionEvent[] = [];
    es.onmessage = (e) => {
      const event = JSON.parse(e.data) as SessionEvent;
      collected.push(event);
      setEvents([...collected]);
      setLoading(false);
    };

    es.onerror = () => {
      setLoading(false);
      // Fall back to regular fetch if SSE fails
      fetch(`${API}/api/sessions/${sessionId}/events`)
        .then(r => r.json())
        .then(data => { setEvents(data); })
        .catch(() => {});
      es.close();
    };

    return () => { es.close(); };
  }, [sessionId]);

  return { events, loading };
}
