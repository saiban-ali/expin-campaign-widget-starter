import { memo } from 'react';
import { Button } from '@/components/ui/button';
import { useT } from '@/hooks/useT';
import { useFilters } from '@/hooks/useFilters';

export const FilterClearAll = memo(function FilterClearAll() {
  const t = useT();
  const [filters, setFilters] = useFilters();

  const hasActiveFilters =
    filters.q !== '' || filters.status.length > 0 || filters.minRate > 0;

  const clearAll = () =>
    setFilters({
      q: '',
      status: [],
      minRate: 0,
      sortKey: 'conversionRate',
      sortDir: 'desc',
    });

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={clearAll}
      disabled={!hasActiveFilters}
      aria-hidden={!hasActiveFilters}
      tabIndex={hasActiveFilters ? 0 : -1}
      className={hasActiveFilters ? '' : 'invisible'}
    >
      {t('filters.clear')}
    </Button>
  );
});
