import { LayerCard } from '@nocoo/basalt';
import { Skeleton } from '@nocoo/basalt/components/skeleton';
import { StatCard, StatGrid } from '@nocoo/basalt/components/stat-card';

const SKELETON_CARDS = [
  { key: 'daemon', title: 'Daemon' },
  { key: 'tokens', title: 'Tokens' },
  { key: 'sessions', title: 'Recent sessions' },
  { key: 'agents', title: 'Agents installed' },
] as const;

export default function OverviewSkeleton() {
  return (
    <div role="status" className="space-y-6" aria-label="Loading overview" aria-busy="true">
      <StatGrid columns={4}>
        {SKELETON_CARDS.map((card) => (
          <StatCard key={card.key} title={card.title} loading />
        ))}
      </StatGrid>
      <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        {['activity', 'availability'].map((key) => (
          <div key={key} className="min-w-0 space-y-3">
            <Skeleton className="h-8 w-36" />
            <LayerCard outlined>
              <LayerCard.Loading />
            </LayerCard>
          </div>
        ))}
      </div>
    </div>
  );
}
