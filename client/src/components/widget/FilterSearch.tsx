import { memo } from 'react';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useT } from '@/hooks/useT';
import { useSearchFilter } from '@/hooks/useFilters';

export const FilterSearch = memo(function FilterSearch() {
  const t = useT();
  const [q, setQ] = useSearchFilter();

  return (
    <div className="flex-1">
      <label className="mb-1 block text-xs font-medium text-muted-foreground">
        {t('filters.search.placeholder')}
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('filters.search.placeholder')}
          className="ps-9"
        />
      </div>
    </div>
  );
});
