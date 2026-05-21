import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

export interface LiveStreamStatus {
  lastEventAt: number | null;
  healthy: boolean;
}

export function useLiveStream<T extends { id: string }, P extends { creatorId: string }>(
  queryKey: readonly unknown[],
  url: string,
  merge: (prev: T, patch: P) => T,
): LiveStreamStatus {
  const qc = useQueryClient();
  const [lastEventAt, setLastEventAt] = useState<number | null>(null);
  const [healthy, setHealthy] = useState(true);

  useEffect(() => {
    const es = new EventSource(url);

    es.onmessage = (e) => {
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
      setHealthy(false);
    };

    return () => es.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qc, url, ...queryKey]);

  return { lastEventAt, healthy };
}
