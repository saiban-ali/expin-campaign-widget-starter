import { useMemo } from 'react';
import type { Creator, CreatorPatch } from '@/api/creators';
import { useCreators } from '@/hooks/useCreators';
import { useLiveStream } from '@/hooks/useLiveStream';
import { useFilters } from '@/hooks/useFilters';
import { useT } from '@/hooks/useT';
import { applyFilters } from '@/lib/filter';
import { FilterBar } from './FilterBar';
import { CreatorTable } from './CreatorTable';
import { TableSkeleton } from './TableSkeleton';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { LiveIndicator } from './LiveIndicator';

const CAMPAIGN_ID = 'demo';

export function CampaignWidget() {
  const t = useT();
  const query = useCreators(CAMPAIGN_ID);
  const [filters, setFilters] = useFilters();

  const { healthy, lastEventAt } = useLiveStream<Creator, CreatorPatch>(
    ['creators', CAMPAIGN_ID],
    `/api/stream?campaignId=${CAMPAIGN_ID}`,
    (prev, p) => ({
      ...prev,
      views: p.views,
      conversions: p.conversions,
      conversionRate: p.conversionRate,
    }),
  );

  const filtered = useMemo(() => {
    if (!query.data) return [];
    return applyFilters(query.data.creators, filters);
  }, [query.data, filters]);

  const clearAllFilters = () =>
    setFilters({ q: '', status: [], minRate: 0, sortKey: 'conversionRate', sortDir: 'desc' });

  return (
    <main className="min-h-screen bg-background p-6 md:p-8">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t('title')}</h1>
          <p className="text-sm text-muted-foreground">{t('subtitle')}</p>
        </div>
        <LiveIndicator healthy={healthy} lastEventAt={lastEventAt} />
      </header>

      <div className="mb-6">
        <FilterBar />
      </div>

      {query.isPending ? (
        <TableSkeleton rows={8} />
      ) : query.isError ? (
        <ErrorState
          title={t('error.fetch.title')}
          retryLabel={t('error.fetch.retry')}
          onRetry={() => query.refetch()}
        />
      ) : query.data && query.data.creators.length === 0 ? (
        <EmptyState title={t('empty.noCreators')} />
      ) : (
        <CreatorTable
          creators={filtered}
          campaignId={CAMPAIGN_ID}
          onClearFilters={clearAllFilters}
        />
      )}
    </main>
  );
}
