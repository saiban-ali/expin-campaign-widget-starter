import { useT } from '@/hooks/useT';
import { FilterBar } from './FilterBar';
import { CreatorList } from './CreatorList';
import { LiveStreamMount } from './LiveStreamMount';

const CAMPAIGN_ID = 'demo';

export function CampaignWidget() {
  const t = useT();
  return (
    <main className="min-h-screen bg-background p-6 md:p-8">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t('title')}</h1>
          <p className="text-sm text-muted-foreground">{t('subtitle')}</p>
        </div>
        <LiveStreamMount campaignId={CAMPAIGN_ID} />
      </header>

      <div className="mb-6">
        <FilterBar />
      </div>

      <CreatorList campaignId={CAMPAIGN_ID} />
    </main>
  );
}
