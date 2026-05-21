import type { Creator } from '@/api/creators';
import type { FiltersState } from '@/hooks/useFilters';

export function applyFilters(creators: Creator[], f: FiltersState): Creator[] {
  const q = f.q.trim().toLowerCase();
  const statusSet = new Set(f.status);

  const filtered = creators.filter((c) => {
    if (q && !c.name.toLowerCase().includes(q) && !c.handle.toLowerCase().includes(q)) {
      return false;
    }
    if (statusSet.size > 0 && !statusSet.has(c.postStatus)) return false;
    if (c.conversionRate < f.minRate) return false;
    return true;
  });

  const dir = f.sortDir === 'asc' ? 1 : -1;
  const key = f.sortKey;

  return [...filtered].sort((a, b) => {
    if (key === 'name') {
      return a.name.localeCompare(b.name) * dir;
    }
    return (a[key] - b[key]) * dir;
  });
}
