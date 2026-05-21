import { useCallback } from 'react';
import type { Creator } from '@/api/creators';
import { useT } from '@/hooks/useT';
import { useFilters, type SortKey } from '@/hooks/useFilters';
import { CreatorRow } from './CreatorRow';
import { EmptyState } from './EmptyState';
import { CreatorTableHeader } from './CreatorTableHeader';

interface Props {
  creators: Creator[];
  campaignId: string;
  onClearFilters: () => void;
}

const defaultDirForKey = (k: SortKey): 'asc' | 'desc' => (k === 'name' ? 'asc' : 'desc');

export function CreatorTable({ creators, campaignId, onClearFilters }: Props) {
  const t = useT();
  const [filters, setFilters] = useFilters();

  const handleSort = useCallback(
    (key: SortKey) => {
      if (filters.sortKey !== key) {
        setFilters({ sortKey: key, sortDir: defaultDirForKey(key) });
        return;
      }
      setFilters({ sortDir: filters.sortDir === 'asc' ? 'desc' : 'asc' });
    },
    [filters.sortKey, filters.sortDir, setFilters],
  );

  if (creators.length === 0) {
    return (
      <EmptyState
        title={t('empty.filteredOut.title')}
        actionLabel={t('empty.filteredOut.cta')}
        onAction={onClearFilters}
      />
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full min-w-[720px] text-sm">
        <CreatorTableHeader
          sortKey={filters.sortKey}
          sortDir={filters.sortDir}
          onSort={handleSort}
        />
        <tbody>
          {creators.map((c) => (
            <CreatorRow key={c.id} creator={c} campaignId={campaignId} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
