import { memo } from 'react';
import { ChevronDown, ChevronUp, ChevronsUpDown } from 'lucide-react';
import { useT } from '@/hooks/useT';
import type { SortDir, SortKey } from '@/hooks/useFilters';

interface Props {
  sortKey: SortKey;
  sortDir: SortDir;
  onSort: (key: SortKey) => void;
}

function CreatorTableHeaderImpl({ sortKey, sortDir, onSort }: Props) {
  const t = useT();
  return (
    <thead className="bg-muted/50 text-start text-xs uppercase text-muted-foreground">
      <tr>
        <SortableTh
          label={t('table.col.creator')}
          active={sortKey === 'name'}
          dir={sortDir}
          onClick={() => onSort('name')}
          sticky
        />
        <th className="px-4 py-3 text-start font-medium">{t('table.col.status')}</th>
        <SortableTh
          label={t('table.col.views')}
          active={sortKey === 'views'}
          dir={sortDir}
          onClick={() => onSort('views')}
        />
        <SortableTh
          label={t('table.col.conversions')}
          active={sortKey === 'conversions'}
          dir={sortDir}
          onClick={() => onSort('conversions')}
        />
        <SortableTh
          label={t('table.col.rate')}
          active={sortKey === 'conversionRate'}
          dir={sortDir}
          onClick={() => onSort('conversionRate')}
        />
        <th className="px-4 py-3 text-end font-medium">{t('table.col.action')}</th>
      </tr>
    </thead>
  );
}

interface SortableThProps {
  label: string;
  active: boolean;
  dir: SortDir;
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

export const CreatorTableHeader = memo(CreatorTableHeaderImpl);
