import { Skeleton } from '@/components/ui/skeleton';

interface Props {
  rows?: number;
}

export function TableSkeleton({ rows = 8 }: Props) {
  return (
    <div className="space-y-2" aria-busy="true" aria-live="polite">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="grid grid-cols-[2fr_1fr_1fr_1fr_1fr_auto] items-center gap-4 rounded-md border p-3"
        >
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-12" />
          <Skeleton className="h-8 w-20" />
        </div>
      ))}
    </div>
  );
}
