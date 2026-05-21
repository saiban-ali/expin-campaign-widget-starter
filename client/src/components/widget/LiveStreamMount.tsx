import type { Creator, CreatorPatch } from '@/api/creators';
import { useLiveStream } from '@/hooks/useLiveStream';
import { LiveIndicator } from './LiveIndicator';

interface Props {
  campaignId: string;
}

// SSE bypasses the Vite proxy. http-proxy mishandles long-lived stream
// reconnects (upstream restart leaves the stream in a stuck state). Direct
// localhost works because the mock-server enables CORS.
const STREAM_BASE = 'http://localhost:4000';

export function LiveStreamMount({ campaignId }: Props) {
  const { healthy, lastEventAt } = useLiveStream<Creator, CreatorPatch>(
    ['creators', campaignId],
    `${STREAM_BASE}/stream?campaignId=${campaignId}`,
    (prev, p) => ({
      ...prev,
      views: p.views,
      conversions: p.conversions,
      conversionRate: p.conversionRate,
    }),
  );
  return <LiveIndicator healthy={healthy} lastEventAt={lastEventAt} />;
}
