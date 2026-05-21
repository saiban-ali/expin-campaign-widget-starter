import { memo } from 'react';
import { useT } from '@/hooks/useT';
import { STATUSES, type StatusValue, useStatusFilter } from '@/hooks/useFilters';

export const FilterStatus = memo(function FilterStatus() {
  const t = useT();
  const [status, setStatus] = useStatusFilter();

  const toggle = (s: StatusValue) => {
    const has = status.includes(s);
    setStatus(has ? status.filter((x) => x !== s) : [...status, s]);
  };

  return (
    <div className="md:w-64">
      <div className="mb-1 text-xs font-medium text-muted-foreground">
        {t('filters.status.label')}
      </div>
      <div className="flex flex-wrap gap-2">
        {STATUSES.map((s) => {
          const active = status.includes(s);
          return (
            <button
              key={s}
              type="button"
              onClick={() => toggle(s)}
              className={
                'rounded-full border px-3 py-1 text-xs transition-colors ' +
                (active
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-input bg-background text-foreground hover:bg-muted')
              }
            >
              {t(`status.${s}`)}
            </button>
          );
        })}
      </div>
    </div>
  );
});
