import {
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

export function useFilters() {
  return useQueryStates(
    {
      q: parseAsString.withDefault('').withOptions({ throttleMs: 250 }),
      status: parseAsArrayOf(parseAsStringLiteral(STATUSES)).withDefault([]),
      minRate: parseAsFloat.withDefault(0),
      sortKey: parseAsStringLiteral(SORT_KEYS).withDefault('conversionRate'),
      sortDir: parseAsStringLiteral(SORT_DIRS).withDefault('desc'),
    },
    { history: 'replace', clearOnDefault: true },
  );
}

export type FiltersState = ReturnType<typeof useFilters>[0];
