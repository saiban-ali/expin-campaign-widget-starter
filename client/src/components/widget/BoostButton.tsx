import { Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { Creator } from '@/api/creators';
import { useBoost } from '@/hooks/useBoost';
import { useT } from '@/hooks/useT';

interface Props {
  creator: Creator;
  campaignId: string;
}

export function BoostButton({ creator, campaignId }: Props) {
  const boost = useBoost(campaignId);
  const t = useT();

  if (creator.boosted) {
    return <Badge variant="secondary">{t('boost.boosted')}</Badge>;
  }

  const isPendingThisRow = boost.isPending && boost.variables === creator.id;

  return (
    <Button
      size="sm"
      variant="default"
      disabled={isPendingThisRow}
      onClick={() => boost.mutate(creator.id)}
    >
      {isPendingThisRow ? (
        <>
          <Loader2 className="me-2 h-3 w-3 animate-spin" />
          {t('boost.pending')}
        </>
      ) : (
        t('boost.cta')
      )}
    </Button>
  );
}
