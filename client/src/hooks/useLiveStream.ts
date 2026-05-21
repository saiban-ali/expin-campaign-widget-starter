import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

export interface LiveStreamStatus {
  lastEventAt: number | null;
  healthy: boolean;
}

const RECONNECT_DELAY_MS = 3000;

export function useLiveStream<T extends { id: string }, P extends { creatorId: string }>(
  queryKey: readonly unknown[],
  url: string,
  merge: (prev: T, patch: P) => T,
): LiveStreamStatus {
  const qc = useQueryClient();
  const [lastEventAt, setLastEventAt] = useState<number | null>(null);
  const [healthy, setHealthy] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let es: EventSource | null = null;
    let retryTimer: number | null = null;

    const connect = () => {
      if (cancelled) return;
      es = new EventSource(url);

      es.onopen = () => {
        if (cancelled) return;
        setHealthy(true);
      };

      es.onmessage = (e) => {
        if (cancelled) return;
        let patch: P;
        try {
          patch = JSON.parse(e.data) as P;
        } catch {
          return;
        }
        setLastEventAt(Date.now());
        setHealthy(true);
        qc.setQueryData(queryKey, (cur: { creators: T[] } | undefined) => {
          if (!cur) return cur;
          let touched = false;
          const creators = cur.creators.map((c) => {
            if (c.id !== patch.creatorId) return c;
            touched = true;
            return merge(c, patch);
          });
          return touched ? { ...cur, creators } : cur;
        });
      };

      es.onerror = () => {
        // Browser EventSource may put itself in CLOSED state on certain proxy/HTTP errors
        // and not auto-reconnect. Close it ourselves and schedule a fresh connection.
        setHealthy(false);
        es?.close();
        es = null;
        if (!cancelled) {
          retryTimer = window.setTimeout(connect, RECONNECT_DELAY_MS);
        }
      };
    };

    connect();

    return () => {
      cancelled = true;
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      es?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qc, url, ...queryKey]);

  return { lastEventAt, healthy };
}
