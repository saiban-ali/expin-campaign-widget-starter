import { useEffect, useState } from 'react';
import { useT } from '@/hooks/useT';

interface Props {
  healthy: boolean;
  lastEventAt: number | null;
  freshnessMs?: number;
}

export function LiveIndicator({ healthy, lastEventAt, freshnessMs = 30_000 }: Props) {
  const t = useT();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 10_000);
    return () => window.clearInterval(id);
  }, []);

  const isFresh = lastEventAt !== null && now - lastEventAt < freshnessMs;
  const on = healthy && isFresh;

  return (
    <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
      <span
        aria-hidden="true"
        className={
          'inline-block h-2 w-2 rounded-full ' +
          (on ? 'bg-emerald-500 animate-pulse' : 'bg-muted-foreground/40')
        }
      />
      {on ? t('live.label.on') : t('live.label.off')}
    </span>
  );
}
