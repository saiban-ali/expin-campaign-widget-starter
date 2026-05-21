import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { useT } from '@/hooks/useT';
import { useFilters, STATUSES, type StatusValue } from '@/hooks/useFilters';
import { useLocale } from '@/hooks/useLocale';
import { formatPercent } from '@/lib/format';

export function FilterBar() {
  const t = useT();
  const { lang, setLang } = useLocale();
  const [filters, setFilters] = useFilters();

  const toggleStatus = (s: StatusValue) => {
    const has = filters.status.includes(s);
    const next = has ? filters.status.filter((x) => x !== s) : [...filters.status, s];
    setFilters({ status: next });
  };

  const hasActiveFilters =
    filters.q !== '' ||
    filters.status.length > 0 ||
    filters.minRate > 0;

  const clearAll = () =>
    setFilters({ q: '', status: [], minRate: 0, sortKey: 'conversionRate', sortDir: 'desc' });

  return (
    <div className="flex flex-col gap-4 rounded-lg border bg-card p-4 md:flex-row md:items-end md:gap-6">
      <div className="flex-1">
        <label className="mb-1 block text-xs font-medium text-muted-foreground">
          {t('filters.search.placeholder')}
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={filters.q}
            onChange={(e) => setFilters({ q: e.target.value })}
            placeholder={t('filters.search.placeholder')}
            className="ps-9"
          />
        </div>
      </div>

      <div className="md:w-64">
        <div className="mb-1 text-xs font-medium text-muted-foreground">
          {t('filters.status.label')}
        </div>
        <div className="flex flex-wrap gap-2">
          {STATUSES.map((s) => {
            const active = filters.status.includes(s);
            return (
              <button
                key={s}
                type="button"
                onClick={() => toggleStatus(s)}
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

      <div className="md:w-64">
        <div className="mb-1 flex items-center justify-between text-xs font-medium text-muted-foreground">
          <span>{t('filters.minRate.label')}</span>
          <span className="tabular-nums">{formatPercent(filters.minRate, lang)}</span>
        </div>
        <Slider
          value={[filters.minRate]}
          min={0}
          max={0.25}
          step={0.005}
          onValueChange={(v) => setFilters({ minRate: v[0] })}
        />
      </div>

      <div className="flex items-center gap-2">
        {hasActiveFilters ? (
          <Button variant="ghost" size="sm" onClick={clearAll}>
            {t('filters.clear')}
          </Button>
        ) : null}
        <Button
          variant="outline"
          size="sm"
          onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
        >
          {t('lang.toggle')}
        </Button>
      </div>
    </div>
  );
}
