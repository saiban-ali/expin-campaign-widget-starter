import { ChevronDown, ChevronUp, ChevronsUpDown } from 'lucide-react';
import type { Creator } from '@/api/creators';
import { useT } from '@/hooks/useT';
import { useFilters, type SortKey } from '@/hooks/useFilters';
import { CreatorRow } from './CreatorRow';
import { EmptyState } from './EmptyState';

interface Props {
  creators: Creator[];
  campaignId: string;
  onClearFilters: () => void;
}

// Numeric columns default to desc on first click; name defaults to asc.
const defaultDirForKey = (k: SortKey): 'asc' | 'desc' => (k === 'name' ? 'asc' : 'desc');

export function CreatorTable({ creators, campaignId, onClearFilters }: Props) {
  const t = useT();
  const [filters, setFilters] = useFilters();

  const handleSort = (key: SortKey) => {
    if (filters.sortKey !== key) {
      setFilters({ sortKey: key, sortDir: defaultDirForKey(key) });
      return;
    }
    setFilters({ sortDir: filters.sortDir === 'asc' ? 'desc' : 'asc' });
  };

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
        <thead className="bg-muted/50 text-start text-xs uppercase text-muted-foreground">
          <tr>
            <SortableTh
              label={t('table.col.creator')}
              active={filters.sortKey === 'name'}
              dir={filters.sortDir}
              onClick={() => handleSort('name')}
              sticky
            />
            <th className="px-4 py-3 text-start font-medium">{t('table.col.status')}</th>
            <SortableTh
              label={t('table.col.views')}
              active={filters.sortKey === 'views'}
              dir={filters.sortDir}
              onClick={() => handleSort('views')}
            />
            <SortableTh
              label={t('table.col.conversions')}
              active={filters.sortKey === 'conversions'}
              dir={filters.sortDir}
              onClick={() => handleSort('conversions')}
            />
            <SortableTh
              label={t('table.col.rate')}
              active={filters.sortKey === 'conversionRate'}
              dir={filters.sortDir}
              onClick={() => handleSort('conversionRate')}
            />
            <th className="px-4 py-3 text-end font-medium">{t('table.col.action')}</th>
          </tr>
        </thead>
        <tbody>
          {creators.map((c) => (
            <CreatorRow key={c.id} creator={c} campaignId={campaignId} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface SortableThProps {
  label: string;
  active: boolean;
  dir: 'asc' | 'desc';
  onClick: () => void;
  sticky?: boolean;
}

function SortableTh({ label, active, dir, onClick, sticky }: SortableThProps) {
  return (
    <th className={'px-4 py-3 font-medium ' + (sticky ? 'sticky start-0 bg-muted/50' : '')}>
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center gap-1 hover:text-foreground"
      >
        <span>{label}</span>
        {active ? (
          dir === 'asc' ? (
            <ChevronUp className="h-3 w-3" />
          ) : (
            <ChevronDown className="h-3 w-3" />
          )
        ) : (
          <ChevronsUpDown className="h-3 w-3 opacity-50" />
        )}
      </button>
    </th>
  );
}
