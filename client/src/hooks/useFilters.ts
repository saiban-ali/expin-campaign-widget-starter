import {
  useQueryState,
  useQueryStates,
  parseAsString,
  parseAsArrayOf,
  parseAsStringLiteral,
  parseAsFloat,
} from 'nuqs';

export const STATUSES = ['pending', 'live', 'completed'] as const;
export const SORT_KEYS = ['conversionRate', 'views', 'conversions', 'name'] as const;
export const SORT_DIRS = ['asc', 'desc'] as const;

export type StatusValue = (typeof STATUSES)[number];
export type SortKey = (typeof SORT_KEYS)[number];
export type SortDir = (typeof SORT_DIRS)[number];

const sharedOptions = { history: 'replace' as const, clearOnDefault: true };

export const filterParsers = {
  q: parseAsString.withDefault('').withOptions({ ...sharedOptions, throttleMs: 250 }),
  status: parseAsArrayOf(parseAsStringLiteral(STATUSES)).withDefault([]).withOptions(sharedOptions),
  minRate: parseAsFloat.withDefault(0).withOptions(sharedOptions),
  sortKey: parseAsStringLiteral(SORT_KEYS).withDefault('conversionRate').withOptions(sharedOptions),
  sortDir: parseAsStringLiteral(SORT_DIRS).withDefault('desc').withOptions(sharedOptions),
};

export function useFilters() {
  return useQueryStates(filterParsers, sharedOptions);
}

export type FiltersState = ReturnType<typeof useFilters>[0];

export const useSearchFilter = () => useQueryState('q', filterParsers.q);
export const useStatusFilter = () => useQueryState('status', filterParsers.status);
export const useMinRateFilter = () => useQueryState('minRate', filterParsers.minRate);
