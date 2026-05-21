import { memo } from 'react';
import { Slider } from '@/components/ui/slider';
import { useT } from '@/hooks/useT';
import { useMinRateFilter } from '@/hooks/useFilters';
import { useLocale } from '@/hooks/useLocale';
import { formatPercent } from '@/lib/format';

export const FilterMinRate = memo(function FilterMinRate() {
  const t = useT();
  const { lang } = useLocale();
  const [minRate, setMinRate] = useMinRateFilter();

  return (
    <div className="md:w-64">
      <div className="mb-1 flex items-center justify-between text-xs font-medium text-muted-foreground">
        <span>{t('filters.minRate.label')}</span>
        <span className="tabular-nums">{formatPercent(minRate, lang)}</span>
      </div>
      <Slider
        value={[minRate]}
        min={0}
        max={0.25}
        step={0.005}
        onValueChange={(v) => setMinRate(v[0])}
      />
    </div>
  );
});
