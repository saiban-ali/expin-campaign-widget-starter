import { useCallback, useMemo } from 'react';
import { useCreators } from '@/hooks/useCreators';
import { useFilters } from '@/hooks/useFilters';
import { useT } from '@/hooks/useT';
import { applyFilters } from '@/lib/filter';
import { CreatorTable } from './CreatorTable';
import { TableSkeleton } from './TableSkeleton';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';

interface Props {
  campaignId: string;
}

export function CreatorList({ campaignId }: Props) {
  const t = useT();
  const query = useCreators(campaignId);
  const [filters, setFilters] = useFilters();

  const filtered = useMemo(() => {
    if (!query.data) return [];
    return applyFilters(query.data.creators, filters);
  }, [query.data, filters]);

  const clearAllFilters = useCallback(
    () =>
      setFilters({
        q: '',
        status: [],
        minRate: 0,
        sortKey: 'conversionRate',
        sortDir: 'desc',
      }),
    [setFilters],
  );

  if (query.isPending) return <TableSkeleton rows={8} />;
  if (query.isError) {
    return (
      <ErrorState
        title={t('error.fetch.title')}
        retryLabel={t('error.fetch.retry')}
        onRetry={() => query.refetch()}
      />
    );
  }
  if (query.data && query.data.creators.length === 0) {
    return <EmptyState title={t('empty.noCreators')} />;
  }
  return (
    <CreatorTable
      creators={filtered}
      campaignId={campaignId}
      onClearFilters={clearAllFilters}
    />
  );
}
