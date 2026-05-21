import { memo, useEffect, useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import type { Creator } from '@/api/creators';
import { useT } from '@/hooks/useT';
import { useLocale } from '@/hooks/useLocale';
import { formatNumber, formatPercent } from '@/lib/format';
import { BoostButton } from './BoostButton';

interface Props {
  creator: Creator;
  campaignId: string;
}

const statusVariant: Record<
  Creator['postStatus'],
  'default' | 'secondary' | 'outline'
> = {
  live: 'default',
  completed: 'secondary',
  pending: 'outline',
};

function CreatorRowImpl({ creator, campaignId }: Props) {
  const t = useT();
  const { lang } = useLocale();
  const prevViews = useRef(creator.views);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    if (prevViews.current !== creator.views) {
      prevViews.current = creator.views;
      setFlash(true);
      const id = window.setTimeout(() => setFlash(false), 600);
      return () => window.clearTimeout(id);
    }
  }, [creator.views, creator.conversions, creator.conversionRate]);

  return (
    <tr
      className={
        'border-b transition-colors duration-500 ' +
        (flash ? 'bg-yellow-100/60 dark:bg-yellow-900/30' : 'bg-transparent')
      }
    >
      <td className="sticky start-0 bg-background px-4 py-3">
        <div className="font-medium">{creator.name}</div>
        <div className="text-xs text-muted-foreground">{creator.handle}</div>
      </td>
      <td className="px-4 py-3">
        <Badge variant={statusVariant[creator.postStatus]}>
          {t(`status.${creator.postStatus}`)}
        </Badge>
      </td>
      <td className="px-4 py-3 tabular-nums">{formatNumber(creator.views, lang)}</td>
      <td className="px-4 py-3 tabular-nums">{formatNumber(creator.conversions, lang)}</td>
      <td className="px-4 py-3 tabular-nums">{formatPercent(creator.conversionRate, lang)}</td>
      <td className="px-4 py-3 text-end">
        <BoostButton creator={creator} campaignId={campaignId} />
      </td>
    </tr>
  );
}

export const CreatorRow = memo(CreatorRowImpl);
