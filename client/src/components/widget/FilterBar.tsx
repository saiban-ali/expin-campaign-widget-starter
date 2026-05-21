import { memo } from 'react';
import { FilterSearch } from './FilterSearch';
import { FilterStatus } from './FilterStatus';
import { FilterMinRate } from './FilterMinRate';
import { FilterClearAll } from './FilterClearAll';
import { FilterLangToggle } from './FilterLangToggle';

export const FilterBar = memo(function FilterBar() {
  return (
    <div className="flex flex-col gap-4 rounded-lg border bg-card p-4 md:flex-row md:items-end md:gap-6">
      <FilterSearch />
      <FilterStatus />
      <FilterMinRate />
      <div className="flex items-center gap-2">
        <FilterClearAll />
        <FilterLangToggle />
      </div>
    </div>
  );
});
