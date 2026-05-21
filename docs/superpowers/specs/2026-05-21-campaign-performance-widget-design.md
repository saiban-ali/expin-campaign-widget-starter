# Campaign Performance Widget — Design

**Date:** 2026-05-21
**Owner:** saiban@bubeckmedia.com
**Time budget:** ~6h (solid build, not minimum-viable, not ambitious)
**Brief:** `docs/expin-take-home-task-final.pdf`

## Goal

Build a merchant-facing Campaign Performance widget against the bundled local mock API. The widget shows live per-creator performance for a campaign with 20–100 creators and lets the merchant boost underperformers. All six brief requirements must be met cleanly; polish is reserved for what graders see first.

## Requirements (from brief)

1. **Creator performance table** — name, post status (pending/live/completed), views, conversions, conversion rate, Boost button. Default sort = conversion rate descending.
2. **Filter bar** — post status (multi-select), minimum conversion rate (slider), search by creator name. Filter state in URL query params (shareable).
3. **Live updates** — performance numbers change every 2–5s via SSE. Smooth, no janky full re-renders.
4. **Boost action** — optimistically mark boosted, fire API call (1–3s latency, 70% success / 30% 500), revert on failure with toast.
5. **Empty / loading / error states** — every surface handles them cleanly.
6. **Arabic + English support** — UI toggle. Real RTL parity, not faked.

## Locked architecture decisions (from CLAUDE.md)

- Filters → URL query params (via `nuqs`, not Zustand, not component state).
- SSE → TanStack Query `setQueryData` patching. Never invalidation.
- Optimistic boost → `useMutation` `onMutate` + `onError` rollback.
- RTL → `dir` attribute + Tailwind logical properties (`ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`, `end-*`). No `rtl:` variants.
- i18n → custom `useT` hook + `en.json` / `ar.json`. No react-i18next.

## Brainstormed scope choices

- **Sort:** column-header click cycles direction on views/conversions/rate/name. First click on a new column = `desc` (high-to-low) for numeric columns, `asc` for name. Subsequent clicks toggle. Sort state in URL (`?sort=views.desc`). Shareable.
- **Live-update feedback:** subtle row background flash (yellow→fade ~600ms) on SSE patch. Numbers swap instantly. No CountUp animation.
- **Language:** toggle persisted in URL (`?lang=ar`), western digits in both locales (locale-aware thousand separators only).
- **Responsive:** desktop-first table. Below ~720px: horizontal scroll + sticky **Creator** column (name + handle) pinned to the leading edge using `start-0` so it stays visible while scrolling other columns. No card view.
- **Testing:** no test runner wired by default. Manual verification + chrome-devtools MCP. Add `vitest` + one `filter.ts` unit test only if time permits at the end.

## Folder structure

```
client/src/
  api/
    creators.ts          # GET /creators fetcher, types
    boost.ts             # POST boost mutation fn
  hooks/
    useCreators.ts       # useQuery wrapper, exports queryKey
    useBoost.ts          # useMutation with onMutate/onError rollback
    useLiveStream.ts     # generic SSE hook, takes queryKey + merge fn
    useFilters.ts        # nuqs URL state (q, status[], minRate, sortKey, sortDir)
    useLocale.ts         # nuqs lang state, sets <html dir/lang>
    useT.ts              # translation function
  i18n/
    en.json
    ar.json
  components/
    widget/
      CampaignWidget.tsx   # composes filter bar + table; mounts SSE
      FilterBar.tsx        # search + status multi + slider + lang toggle
      CreatorTable.tsx     # header (sortable), body, empty + error surfaces
      CreatorRow.tsx       # memo'd, flash-on-update via ref
      BoostButton.tsx      # idle | pending | boosted
      LiveIndicator.tsx    # green/gray dot in header
      EmptyState.tsx
      ErrorState.tsx
      TableSkeleton.tsx
    ui/                    # shadcn primitives (existing)
  lib/
    format.ts              # Intl number + percent formatters per locale
    filter.ts              # pure filter+sort fn (testable)
  App.tsx
  main.tsx
```

Files target <200 lines. `CreatorRow` is memoized on `(creator, locale)` so only the patched row re-renders on SSE ticks.

## Data flow

```
GET /creators ─┐
               ├─► TanStack Query cache: queryKey = ['creators', campaignId]
SSE /stream ───┘    └─ useLiveStream(['creators','demo']) merges by creatorId
                       via queryClient.setQueryData(key, mapMerge)

URL ?q=anna&status=live,completed&minRate=0.05&sort=views.desc&lang=ar
  └─► useFilters() = { q, status[], minRate, sortKey, sortDir }
       │
       ▼
useFilteredCreators(): selector pulls from query cache, applies pure filter+sort
       │
       ▼
CreatorTable renders rows. CreatorRow memo'd on (creator, locale).

POST boost:
  useBoost.mutate(id)
    onMutate → cancelQueries + setQueryData boosted=true (optimistic)
    onError  → setQueryData rollback to snapshot + toast.error
    onSuccess → toast.success
```

### Race conditions

- **SSE during boost in-flight:** SSE patches `views/conversions/conversionRate`; boost touches `boosted`. No field overlap.
- **Concurrent refetch + boost:** `cancelQueries` in `onMutate` prevents in-flight refetch from clobbering optimistic write.
- **409 already-boosted:** treated as mutation error; rollback restores cache; toast says "Already boosted". Rare since UI disables button on `boosted=true`, but possible across tabs.
- **Concurrent boosts on different creators:** independent mutations, both optimistic in parallel.
- **Early SSE tick before initial fetch:** patcher checks `if (!cur) return cur` — drops the tick. Next tick fixes it.

## URL state schema (nuqs)

```
?q=anna                      search (string)
&status=live,completed       postStatus filter (CSV subset of pending|live|completed)
&minRate=0.05                min conversion rate (0..1)
&sort=conversionRate.desc    sortKey.sortDir
&lang=ar                     en | ar
```

Defaults (omitted from URL when at default):
- `q=""`, `status=[]` (= all), `minRate=0`, `sort=conversionRate.desc`, `lang=en`.

Implementation:

```ts
// hooks/useFilters.ts
import {
  useQueryStates, parseAsString, parseAsArrayOf,
  parseAsStringLiteral, parseAsFloat,
} from 'nuqs';

const STATUSES = ['pending','live','completed'] as const;
const SORT_KEYS = ['conversionRate','views','conversions','name'] as const;
const SORT_DIRS = ['asc','desc'] as const;

export function useFilters() {
  return useQueryStates({
    q:       parseAsString.withDefault('').withOptions({ throttleMs: 250 }),
    status:  parseAsArrayOf(parseAsStringLiteral(STATUSES)).withDefault([]),
    minRate: parseAsFloat.withDefault(0),
    sortKey: parseAsStringLiteral(SORT_KEYS).withDefault('conversionRate'),
    sortDir: parseAsStringLiteral(SORT_DIRS).withDefault('desc'),
  }, { history: 'replace', clearOnDefault: true });
}
```

Lang uses `history: 'push'` so back-button reverts language. Filters use `history: 'replace'` so search-typing and slider-drag don't pollute history.

Search input throttle: nuqs `.withOptions({ throttleMs: 250 })` on `q` so each keystroke doesn't write a URL update on the same tick — feels live without thrashing `history.replaceState`. Slider stays live (no throttle) since `replace` history is cheap and user expects continuous feedback.

Why nuqs:
- Parsers handle clamping, allowlist (unknown status values dropped), CSV array serialization.
- `clearOnDefault: true` keeps default URLs clean (no `?minRate=0`).
- Per-key `history` setting built-in.
- Batches writes across same tick — toggling 3 status chips fast = 1 history entry.
- No router dep required; ships its own `NuqsAdapter`.

`main.tsx` wraps `<App />` in `<NuqsAdapter>`.

## SSE + cache patching

```ts
// hooks/useLiveStream.ts
export function useLiveStream<T extends { id: string }>(
  queryKey: readonly unknown[],
  url: string,
  merge: (prev: T, patch: { creatorId: string } & Partial<T>) => T,
) {
  const qc = useQueryClient();
  const [lastEventAt, setLastEventAt] = useState<number | null>(null);
  const [healthy, setHealthy] = useState(true);

  useEffect(() => {
    const es = new EventSource(url);
    es.onmessage = (e) => {
      const patch = JSON.parse(e.data);
      setLastEventAt(Date.now());
      setHealthy(true);
      qc.setQueryData(queryKey, (cur: { creators: T[] } | undefined) => {
        if (!cur) return cur;
        let touched = false;
        const creators = cur.creators.map(c => {
          if (c.id !== patch.creatorId) return c;
          touched = true;
          return merge(c, patch);
        });
        return touched ? { ...cur, creators } : cur;
      });
    };
    es.onerror = () => setHealthy(false);
    return () => es.close();
  }, [qc, url, ...queryKey]);

  return { lastEventAt, healthy };
}
```

Caller:

```ts
const { healthy, lastEventAt } = useLiveStream(
  ['creators', campaignId],
  `/api/stream?campaignId=${campaignId}`,
  (prev, p) => ({ ...prev, views: p.views, conversions: p.conversions, conversionRate: p.conversionRate }),
);
```

`queryKey` is spread into deps — caller passes a stable-length tuple (`['creators', campaignId]`) so React's deps invariant holds.

Flash-on-update: `CreatorRow` tracks last-seen `views` in a ref. When `views` changes, set `flash=true` for 600ms via `setTimeout`. Tailwind: `bg-yellow-100/60 transition-colors duration-500`. RTL-safe.

Memoization: `CreatorRow = React.memo`. The patcher uses `map()`, so the list ref changes on every tick, but unchanged rows keep the same creator object reference (`c => c` branch) — memo'd rows skip re-render.

## Optimistic boost

```ts
// hooks/useBoost.ts
export function useBoost(campaignId: string) {
  const qc = useQueryClient();
  const key = ['creators', campaignId] as const;
  const t = useT();

  class BoostError extends Error {
    constructor(public status: number, message: string) { super(message); }
  }

  return useMutation({
    mutationFn: async (id: string) => {
      const r = await fetch(`/api/creators/${id}/boost`, { method: 'POST' });
      if (!r.ok) {
        const body = await r.json().catch(() => ({}));
        throw new BoostError(r.status, body.error ?? 'Boost failed');
      }
      return r.json();
    },
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<CreatorsResponse>(key);
      qc.setQueryData<CreatorsResponse>(key, (cur) =>
        cur ? {
          ...cur,
          creators: cur.creators.map(c => c.id === id ? { ...c, boosted: true } : c),
        } : cur,
      );
      return { prev };
    },
    onError: (err, _id, ctx) => {
      const is409 = err instanceof BoostError && err.status === 409;
      if (is409) {
        // Server already considers this creator boosted (e.g. boosted from another tab).
        // Optimistic state matches reality — don't rollback. Inform user; resync to pick up other fields.
        toast.info(t('boost.alreadyBoosted'));
        qc.invalidateQueries({ queryKey: key });
      } else {
        if (ctx?.prev) qc.setQueryData(key, ctx.prev);
        toast.error(t('boost.error'));
      }
    },
    onSuccess: () => toast.success(t('boost.success')),
  });
}
```

`BoostButton` derives its visible state from `(creator.boosted, mutation.isPending, mutation.variables)`:

| Condition | Render |
|---|---|
| `creator.boosted === true` | "Boosted" badge **replaces** the button (no disabled-button affordance) |
| `isPending && variables === creator.id` | spinner inside button, disabled |
| otherwise | "Boost" button, enabled |

## i18n + RTL

```ts
// hooks/useLocale.ts
export function useLocale() {
  const [lang, setLang] = useQueryState(
    'lang',
    parseAsStringLiteral(['en','ar'] as const)
      .withDefault('en')
      .withOptions({ history: 'push', clearOnDefault: true }),
  );
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);
  return { lang, setLang, dir: lang === 'ar' ? 'rtl' : 'ltr' };
}

// hooks/useT.ts
import en from '@/i18n/en.json';
import ar from '@/i18n/ar.json';
const dicts = { en, ar };
export function useT() {
  const { lang } = useLocale();
  return useCallback((key: string, vars?: Record<string,string|number>) => {
    const raw = (dicts[lang] as Record<string,string>)[key] ?? key;
    return vars ? raw.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? '')) : raw;
  }, [lang]);
}
```

### Dict keys (flat, dot-namespaced)

```
title, subtitle
filters.search.placeholder, filters.status.label, filters.minRate.label
filters.clear, filters.boosted.badge
table.col.creator, table.col.status, table.col.views, table.col.conversions, table.col.rate, table.col.action
status.pending, status.live, status.completed
boost.cta, boost.boosted, boost.pending, boost.success, boost.error, boost.alreadyBoosted
empty.noCreators, empty.filteredOut.title, empty.filteredOut.cta
error.fetch.title, error.fetch.retry
live.label.on, live.label.off
lang.toggle
```

### RTL discipline

- All horizontal spacing: `ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`, `end-*`. No `pl-*`, `pr-*`, `ml-*`, `mr-*`, `left-*`, `right-*` in widget code. Shadcn primitives in `components/ui/` exempted (already RTL-aware where it matters).
- Directional icons: sort chevrons stay vertical (no mirror). Search icon stays the same.
- Numbers: `Intl.NumberFormat(lang === 'ar' ? 'en-AE' : 'en-US')` — western digits, locale-aware thousand separators.
- Percent: `Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 })`.
- Native `<table>` flips correctly under `dir="rtl"` — first column becomes right-most. Sticky-column on narrow viewport uses `start-0` (logical).

## Empty / loading / error states

| Surface | Loading | Empty | Error |
|---|---|---|---|
| Initial fetch | `<TableSkeleton rows=8>` matching column widths | n/a | `<ErrorState>`: title + Retry → `query.refetch()` |
| Filtered to 0 (cache has data) | n/a | `<EmptyState>` + "Clear filters" → resets nuqs filter state | n/a |
| Cache empty + 200 OK | n/a | `<EmptyState>`: "No creators in this campaign yet" — no CTA | n/a |
| Boost in-flight | row's button → spinner + disabled | n/a | rollback + `toast.error` |
| SSE drop | n/a (silent auto-reconnect by `EventSource`) | n/a | `<LiveIndicator>` dot goes gray; no toast spam |

`<TableSkeleton>` uses shadcn `<Skeleton>` inside `<table>` rows so column widths match real rows — no layout shift on load.

`<EmptyState>` and `<ErrorState>` are dumb presentational. Props: `{ title, description?, action? }`. Reused across surfaces.

`<LiveIndicator>` (small dot in header next to title):
- green pulse = SSE healthy and message arrived in last 30s
- gray = stream open with no messages in last 30s OR `es.onerror` fired
- Driven by `{ healthy, lastEventAt }` returned from `useLiveStream`. Component computes freshness against `Date.now()` and ticks itself every 10s via `setInterval` to flip green→gray when no events arrive.

## Testing + verification

**Decision: skip test runner. Verify manually + chrome-devtools MCP.**

Reasoning:
- 6h budget. RTL parity and state architecture are integration concerns; unit tests on `filter.ts` give limited grader signal vs the same time spent on UI smoothness.
- Brief explicitly values the Loom walkthrough as the verification artifact.
- If time at the end: add `vitest` + one `filter.ts` unit test as a signal of "I know how to wire tests". Not before.

### Manual verification checklist (must pass pre-commit)

1. Hard reload `localhost:5173` → skeleton shows, table populates, default sort = rate desc.
2. Type in search → URL `?q=...` updates, list filters live.
3. Multi-select status filter → URL `?status=live,completed`, list filters.
4. Slider min rate → URL `?minRate=0.05`, replace history (back button doesn't step every drag tick).
5. Click column header → URL `?sort=views.desc`, table re-sorts.
6. Copy URL with all filters → paste in new tab → state restored.
7. Wait 5s → row flashes yellow on SSE patch, only that row, no full table flicker.
8. Click Boost → spinner → "Boosted" badge optimistically. Repeat ~10 times to hit the 30% failure path: row reverts, error toast.
9. Restart mock-server mid-session → SSE drops, no error toast spam, "Live" dot goes gray, reconnects automatically.
10. Toggle lang → `dir` flips, table column order flips, all spacing mirrors, numbers stay readable.
11. `grep -rE "\b(pl-|pr-|ml-|mr-|left-|right-)" client/src` → empty outside `components/ui/`.
12. `npm --prefix client run lint` (tsc --noEmit) → clean.
13. Narrow window to ~700px → horizontal scroll, first column sticky to leading edge.
14. Filter to zero results → empty state + "Clear filters" works.
15. Stop mock server, refresh → fetch error state with Retry.

## Out of scope

- Pagination / virtualization (50–100 rows fine without).
- Card view on mobile (horizontal scroll instead).
- Dark mode.
- Animated count-up on number updates.
- Arabic-Indic digits (٤٢٥٠٠) — western digits in both locales.
- Real test suite (manual + chrome-devtools MCP, optional one-test signal at end).
- Multi-campaign view; `campaignId=demo` is hardcoded.

## File-by-file deliverable summary

- `client/src/api/creators.ts` — fetcher + Creator/CreatorsResponse types.
- `client/src/api/boost.ts` — POST fn.
- `client/src/hooks/useCreators.ts` — `useQuery` + exported queryKey factory.
- `client/src/hooks/useBoost.ts` — mutation with optimistic/rollback.
- `client/src/hooks/useLiveStream.ts` — generic SSE hook with health + lastEventAt.
- `client/src/hooks/useFilters.ts` — nuqs `useQueryStates`.
- `client/src/hooks/useLocale.ts` — nuqs lang + dir/lang side-effects.
- `client/src/hooks/useT.ts` — translation function.
- `client/src/i18n/en.json` + `ar.json`.
- `client/src/components/widget/CampaignWidget.tsx`
- `client/src/components/widget/FilterBar.tsx`
- `client/src/components/widget/CreatorTable.tsx`
- `client/src/components/widget/CreatorRow.tsx`
- `client/src/components/widget/BoostButton.tsx`
- `client/src/components/widget/LiveIndicator.tsx`
- `client/src/components/widget/EmptyState.tsx`
- `client/src/components/widget/ErrorState.tsx`
- `client/src/components/widget/TableSkeleton.tsx`
- `client/src/lib/format.ts` — `formatNumber`, `formatPercent` per locale.
- `client/src/lib/filter.ts` — pure filter+sort fn.
- `client/src/App.tsx` — render `<CampaignWidget />`.
- `client/src/main.tsx` — wrap in `<NuqsAdapter>`.
- `client/package.json` — add `nuqs`.

## Risks

- **RTL leaks in shadcn `select`/`slider`:** primitives may have hard-coded `right-*` in dropdown chevrons. Mitigation: visual-check during step 10 of verification; patch the component locally if needed.
- **SSE keepalive misread as message:** server sends `: keepalive` comments which `EventSource.onmessage` ignores (only `data:` triggers). Safe.
- **`EventSource` reconnect storm if server is fully down:** browser default is ~3s. Acceptable for take-home. No manual backoff.
- **nuqs + StrictMode double-render:** harmless; nuqs is StrictMode-safe.
