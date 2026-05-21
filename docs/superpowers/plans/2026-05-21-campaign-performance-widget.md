# Campaign Performance Widget Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a merchant-facing Campaign Performance widget (table + URL filters + SSE live updates + optimistic boost + EN/AR with real RTL) against the bundled local mock API on `http://localhost:4000`.

**Architecture:** Single-page React widget. URL is source of truth for filters, sort, lang (via `nuqs`). Server state lives in TanStack Query. SSE patches the cache via `setQueryData` keyed by `creatorId`. Boost is `useMutation` with `onMutate` optimistic write + `onError` rollback (with 409 special-case). RTL via `document.documentElement.dir` + Tailwind logical properties only. i18n via tiny custom `useT` + `en.json`/`ar.json`.

**Tech Stack:** React 18 + Vite + TypeScript, TanStack Query, nuqs, shadcn/ui (button/input/badge/select/slider/skeleton already installed), Tailwind CSS, sonner toaster, Express mock-server.

**Spec:** `docs/superpowers/specs/2026-05-21-campaign-performance-widget-design.md`

**Note on TDD:** The spec deliberately skips a test runner (CLAUDE.md + spec override the skill default). Tasks ship code + manual verification + commit instead of red/green/refactor. Optional final task adds vitest if time permits.

---

## File Structure

**New files (all under `client/src/`):**

- `api/creators.ts` — `Creator`/`CreatorsResponse` types, `fetchCreators(campaignId)`.
- `api/boost.ts` — `boostCreator(id)`, `BoostError` class.
- `hooks/useCreators.ts` — `useQuery` wrapper, exported `creatorsKey` factory.
- `hooks/useBoost.ts` — `useMutation` with optimistic + 409-aware error path.
- `hooks/useLiveStream.ts` — generic SSE hook taking `queryKey` + `merge` fn, returns `{ healthy, lastEventAt }`.
- `hooks/useFilters.ts` — nuqs `useQueryStates` for `q / status / minRate / sortKey / sortDir`.
- `hooks/useLocale.ts` — nuqs `lang` state, side-effects `<html dir lang>`.
- `hooks/useT.ts` — translation lookup against dict for current lang.
- `i18n/en.json`, `i18n/ar.json` — translation dictionaries.
- `lib/format.ts` — `formatNumber(n, lang)`, `formatPercent(n, lang)`.
- `lib/filter.ts` — pure `applyFilters(creators, filters)` returning filtered + sorted list.
- `components/widget/CampaignWidget.tsx` — composes everything; mounts SSE.
- `components/widget/FilterBar.tsx` — search + status multi + slider + lang toggle.
- `components/widget/CreatorTable.tsx` — header (sortable), tbody, empty/error surfaces.
- `components/widget/CreatorRow.tsx` — memo'd row with flash-on-update.
- `components/widget/BoostButton.tsx` — idle / pending / boosted states.
- `components/widget/LiveIndicator.tsx` — green/gray dot driven by SSE health + freshness.
- `components/widget/EmptyState.tsx`, `ErrorState.tsx`, `TableSkeleton.tsx` — dumb presentational.

**Modified files:**

- `client/src/App.tsx` — replace placeholder with `<CampaignWidget />`.
- `client/src/main.tsx` — wrap in `<NuqsAdapter>`.
- `client/package.json` — add `nuqs`.
- `README.md` — append "Submission notes" section at the end (decisions, what I'd do next).

---

## Task 1: Install nuqs + wire adapter

**Files:**
- Modify: `client/package.json`
- Modify: `client/src/main.tsx`

- [ ] **Step 1: Install nuqs**

Run from repo root:
```bash
npm --prefix client install nuqs
```
Expected: `nuqs` added to `client/package.json` dependencies, no errors.

- [ ] **Step 2: Wrap app in NuqsAdapter**

Edit `client/src/main.tsx` — add the import and wrapper:

```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NuqsAdapter } from 'nuqs/adapters/react';
import { Toaster } from 'sonner';
import App from './App';
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <NuqsAdapter>
      <QueryClientProvider client={queryClient}>
        <App />
        <Toaster position="top-right" richColors />
      </QueryClientProvider>
    </NuqsAdapter>
  </React.StrictMode>,
);
```

- [ ] **Step 3: Verify build**

Run:
```bash
npm --prefix client run lint
```
Expected: clean exit (no TS errors).

- [ ] **Step 4: Commit**

```bash
git add client/package.json client/package-lock.json client/src/main.tsx
git commit -m "add nuqs and wire adapter"
```

---

## Task 2: API types + fetchers

**Files:**
- Create: `client/src/api/creators.ts`
- Create: `client/src/api/boost.ts`

- [ ] **Step 1: Write creators API**

Create `client/src/api/creators.ts`:

```ts
export type PostStatus = 'pending' | 'live' | 'completed';

export interface Creator {
  id: string;
  name: string;
  handle: string;
  postStatus: PostStatus;
  views: number;
  conversions: number;
  conversionRate: number;
  boosted: boolean;
}

export interface CreatorsResponse {
  campaignId: string;
  creators: Creator[];
}

export interface CreatorPatch {
  creatorId: string;
  views: number;
  conversions: number;
  conversionRate: number;
}

export async function fetchCreators(campaignId: string): Promise<CreatorsResponse> {
  const res = await fetch(`/api/creators?campaignId=${encodeURIComponent(campaignId)}`);
  if (!res.ok) throw new Error(`Failed to load creators (${res.status})`);
  return res.json();
}
```

- [ ] **Step 2: Write boost API**

Create `client/src/api/boost.ts`:

```ts
import type { Creator } from './creators';

export class BoostError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'BoostError';
  }
}

interface BoostSuccess {
  ok: true;
  creator: Creator;
}

export async function boostCreator(id: string): Promise<BoostSuccess> {
  const res = await fetch(`/api/creators/${encodeURIComponent(id)}/boost`, {
    method: 'POST',
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({} as { error?: string }));
    throw new BoostError(res.status, body.error ?? 'Boost failed');
  }
  return res.json();
}
```

- [ ] **Step 3: Verify build**

Run:
```bash
npm --prefix client run lint
```
Expected: clean.

- [ ] **Step 4: Commit**

```bash
git add client/src/api
git commit -m "add creators and boost api modules"
```

---

## Task 3: i18n dictionaries

**Files:**
- Create: `client/src/i18n/en.json`
- Create: `client/src/i18n/ar.json`
- Modify: `client/tsconfig.json` (only if JSON import errors — verify in Step 4)

- [ ] **Step 1: Write English dict**

Create `client/src/i18n/en.json`:

```json
{
  "title": "Campaign Performance",
  "subtitle": "Live performance per creator. Boost underperformers.",
  "lang.toggle": "العربية",
  "live.label.on": "Live",
  "live.label.off": "Reconnecting",
  "filters.search.placeholder": "Search creators…",
  "filters.status.label": "Status",
  "filters.status.placeholder": "All statuses",
  "filters.minRate.label": "Min conversion rate",
  "filters.clear": "Clear filters",
  "table.col.creator": "Creator",
  "table.col.status": "Status",
  "table.col.views": "Views",
  "table.col.conversions": "Conversions",
  "table.col.rate": "Conv. rate",
  "table.col.action": "Action",
  "status.pending": "Pending",
  "status.live": "Live",
  "status.completed": "Completed",
  "boost.cta": "Boost",
  "boost.pending": "Boosting…",
  "boost.boosted": "Boosted",
  "boost.success": "Creator boosted",
  "boost.error": "Boost failed — try again",
  "boost.alreadyBoosted": "Creator is already boosted",
  "empty.noCreators": "No creators in this campaign yet.",
  "empty.filteredOut.title": "No creators match these filters",
  "empty.filteredOut.cta": "Clear filters",
  "error.fetch.title": "Couldn't load creators",
  "error.fetch.retry": "Retry"
}
```

- [ ] **Step 2: Write Arabic dict**

Create `client/src/i18n/ar.json`:

```json
{
  "title": "أداء الحملة",
  "subtitle": "أداء حي لكل صانع محتوى. عزّز الأداء الأضعف.",
  "lang.toggle": "English",
  "live.label.on": "مباشر",
  "live.label.off": "جارٍ إعادة الاتصال",
  "filters.search.placeholder": "ابحث عن صانع محتوى…",
  "filters.status.label": "الحالة",
  "filters.status.placeholder": "كل الحالات",
  "filters.minRate.label": "أدنى معدل تحويل",
  "filters.clear": "مسح الفلاتر",
  "table.col.creator": "صانع المحتوى",
  "table.col.status": "الحالة",
  "table.col.views": "المشاهدات",
  "table.col.conversions": "التحويلات",
  "table.col.rate": "معدل التحويل",
  "table.col.action": "إجراء",
  "status.pending": "قيد الانتظار",
  "status.live": "مباشر",
  "status.completed": "مكتمل",
  "boost.cta": "تعزيز",
  "boost.pending": "جارٍ التعزيز…",
  "boost.boosted": "تم التعزيز",
  "boost.success": "تم تعزيز صانع المحتوى",
  "boost.error": "فشل التعزيز — حاول مرة أخرى",
  "boost.alreadyBoosted": "صانع المحتوى معزّز مسبقاً",
  "empty.noCreators": "لا يوجد صنّاع محتوى في هذه الحملة بعد.",
  "empty.filteredOut.title": "لا يوجد صنّاع محتوى يطابقون هذه الفلاتر",
  "empty.filteredOut.cta": "مسح الفلاتر",
  "error.fetch.title": "تعذّر تحميل صنّاع المحتوى",
  "error.fetch.retry": "إعادة المحاولة"
}
```

- [ ] **Step 3: Verify build**

Run:
```bash
npm --prefix client run lint
```
Expected: clean (Vite + TS resolve `*.json` imports out of the box; `tsconfig.json` already has `"esModuleInterop"`-compatible defaults).

If a "cannot find module" error appears, edit `client/tsconfig.json` and add `"resolveJsonModule": true` to `compilerOptions`. Otherwise skip this edit.

- [ ] **Step 4: Commit**

```bash
git add client/src/i18n client/tsconfig.json
git commit -m "add en and ar translation dictionaries"
```

---

## Task 4: useLocale + useT hooks

**Files:**
- Create: `client/src/hooks/useLocale.ts`
- Create: `client/src/hooks/useT.ts`

- [ ] **Step 1: Write useLocale**

Create `client/src/hooks/useLocale.ts`:

```ts
import { useEffect } from 'react';
import { useQueryState, parseAsStringLiteral } from 'nuqs';

export const LANGS = ['en', 'ar'] as const;
export type Lang = (typeof LANGS)[number];

export function useLocale() {
  const [lang, setLang] = useQueryState(
    'lang',
    parseAsStringLiteral(LANGS)
      .withDefault('en')
      .withOptions({ history: 'push', clearOnDefault: true }),
  );

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  return {
    lang,
    setLang,
    dir: (lang === 'ar' ? 'rtl' : 'ltr') as 'rtl' | 'ltr',
  };
}
```

- [ ] **Step 2: Write useT**

Create `client/src/hooks/useT.ts`:

```ts
import { useCallback } from 'react';
import en from '@/i18n/en.json';
import ar from '@/i18n/ar.json';
import { useLocale, type Lang } from './useLocale';

const dicts: Record<Lang, Record<string, string>> = { en, ar };

export function useT() {
  const { lang } = useLocale();
  return useCallback(
    (key: string, vars?: Record<string, string | number>): string => {
      const raw = dicts[lang][key] ?? key;
      if (!vars) return raw;
      return raw.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
    },
    [lang],
  );
}
```

- [ ] **Step 3: Verify build**

Run:
```bash
npm --prefix client run lint
```
Expected: clean.

- [ ] **Step 4: Commit**

```bash
git add client/src/hooks/useLocale.ts client/src/hooks/useT.ts
git commit -m "add useLocale and useT hooks"
```

---

## Task 5: useCreators query hook

**Files:**
- Create: `client/src/hooks/useCreators.ts`

- [ ] **Step 1: Write the hook**

Create `client/src/hooks/useCreators.ts`:

```ts
import { useQuery } from '@tanstack/react-query';
import { fetchCreators } from '@/api/creators';

export const creatorsKey = (campaignId: string) => ['creators', campaignId] as const;

export function useCreators(campaignId: string) {
  return useQuery({
    queryKey: creatorsKey(campaignId),
    queryFn: () => fetchCreators(campaignId),
    staleTime: 30_000,
  });
}
```

- [ ] **Step 2: Verify build**

Run:
```bash
npm --prefix client run lint
```
Expected: clean.

- [ ] **Step 3: Commit**

```bash
git add client/src/hooks/useCreators.ts
git commit -m "add useCreators query hook"
```

---

## Task 6: useFilters (nuqs URL state)

**Files:**
- Create: `client/src/hooks/useFilters.ts`

- [ ] **Step 1: Write the hook**

Create `client/src/hooks/useFilters.ts`:

```ts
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
```

- [ ] **Step 2: Verify build**

Run:
```bash
npm --prefix client run lint
```
Expected: clean.

- [ ] **Step 3: Commit**

```bash
git add client/src/hooks/useFilters.ts
git commit -m "add useFilters nuqs hook"
```

---

## Task 7: lib/filter — pure filter + sort

**Files:**
- Create: `client/src/lib/filter.ts`

- [ ] **Step 1: Write the function**

Create `client/src/lib/filter.ts`:

```ts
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
```

- [ ] **Step 2: Verify build**

Run:
```bash
npm --prefix client run lint
```
Expected: clean.

- [ ] **Step 3: Commit**

```bash
git add client/src/lib/filter.ts
git commit -m "add pure filter and sort fn"
```

---

## Task 8: lib/format — locale-aware Intl wrappers

**Files:**
- Create: `client/src/lib/format.ts`

- [ ] **Step 1: Write the helpers**

Create `client/src/lib/format.ts`:

```ts
import type { Lang } from '@/hooks/useLocale';

// Western digits in both locales; only thousand separator + percent symbol differ.
const localeMap: Record<Lang, string> = {
  en: 'en-US',
  ar: 'en-AE',
};

const numberCache = new Map<string, Intl.NumberFormat>();
const percentCache = new Map<string, Intl.NumberFormat>();

function getNumber(lang: Lang) {
  const k = localeMap[lang];
  let f = numberCache.get(k);
  if (!f) {
    f = new Intl.NumberFormat(k);
    numberCache.set(k, f);
  }
  return f;
}

function getPercent(lang: Lang) {
  const k = localeMap[lang];
  let f = percentCache.get(k);
  if (!f) {
    f = new Intl.NumberFormat(k, { style: 'percent', maximumFractionDigits: 1 });
    percentCache.set(k, f);
  }
  return f;
}

export function formatNumber(n: number, lang: Lang): string {
  return getNumber(lang).format(n);
}

export function formatPercent(n: number, lang: Lang): string {
  return getPercent(lang).format(n);
}
```

- [ ] **Step 2: Verify build**

Run:
```bash
npm --prefix client run lint
```
Expected: clean.

- [ ] **Step 3: Commit**

```bash
git add client/src/lib/format.ts
git commit -m "add locale-aware number and percent formatters"
```

---

## Task 9: useLiveStream — SSE + cache patch

**Files:**
- Create: `client/src/hooks/useLiveStream.ts`

- [ ] **Step 1: Write the hook**

Create `client/src/hooks/useLiveStream.ts`:

```ts
import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

export interface LiveStreamStatus {
  lastEventAt: number | null;
  healthy: boolean;
}

export function useLiveStream<T extends { id: string }, P extends { creatorId: string }>(
  queryKey: readonly unknown[],
  url: string,
  merge: (prev: T, patch: P) => T,
): LiveStreamStatus {
  const qc = useQueryClient();
  const [lastEventAt, setLastEventAt] = useState<number | null>(null);
  const [healthy, setHealthy] = useState(true);

  useEffect(() => {
    const es = new EventSource(url);

    es.onmessage = (e) => {
      let patch: P;
      try {
        patch = JSON.parse(e.data) as P;
      } catch {
        return;
      }
      setLastEventAt(Date.now());
      setHealthy(true);
      qc.setQueryData(queryKey, (cur: { creators: T[] } | undefined) => {
        if (!cur) return cur;
        let touched = false;
        const creators = cur.creators.map((c) => {
          if (c.id !== patch.creatorId) return c;
          touched = true;
          return merge(c, patch);
        });
        return touched ? { ...cur, creators } : cur;
      });
    };

    es.onerror = () => {
      setHealthy(false);
    };

    return () => es.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qc, url, ...queryKey]);

  return { lastEventAt, healthy };
}
```

- [ ] **Step 2: Verify build**

Run:
```bash
npm --prefix client run lint
```
Expected: clean.

- [ ] **Step 3: Commit**

```bash
git add client/src/hooks/useLiveStream.ts
git commit -m "add useLiveStream sse hook"
```

---

## Task 10: useBoost — optimistic mutation with 409 path

**Files:**
- Create: `client/src/hooks/useBoost.ts`

- [ ] **Step 1: Write the hook**

Create `client/src/hooks/useBoost.ts`:

```ts
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { boostCreator, BoostError } from '@/api/boost';
import type { CreatorsResponse } from '@/api/creators';
import { creatorsKey } from './useCreators';
import { useT } from './useT';

export function useBoost(campaignId: string) {
  const qc = useQueryClient();
  const key = creatorsKey(campaignId);
  const t = useT();

  return useMutation({
    mutationFn: (id: string) => boostCreator(id),
    onMutate: async (id: string) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<CreatorsResponse>(key);
      qc.setQueryData<CreatorsResponse>(key, (cur) =>
        cur
          ? {
              ...cur,
              creators: cur.creators.map((c) =>
                c.id === id ? { ...c, boosted: true } : c,
              ),
            }
          : cur,
      );
      return { prev };
    },
    onError: (err, _id, ctx) => {
      const is409 = err instanceof BoostError && err.status === 409;
      if (is409) {
        // Server says it IS boosted — optimistic state matches reality.
        toast.info(t('boost.alreadyBoosted'));
        qc.invalidateQueries({ queryKey: key });
        return;
      }
      if (ctx?.prev) qc.setQueryData(key, ctx.prev);
      toast.error(t('boost.error'));
    },
    onSuccess: () => {
      toast.success(t('boost.success'));
    },
  });
}
```

- [ ] **Step 2: Verify build**

Run:
```bash
npm --prefix client run lint
```
Expected: clean.

- [ ] **Step 3: Commit**

```bash
git add client/src/hooks/useBoost.ts
git commit -m "add useBoost optimistic mutation"
```

---

## Task 11: Dumb presentational components

**Files:**
- Create: `client/src/components/widget/EmptyState.tsx`
- Create: `client/src/components/widget/ErrorState.tsx`
- Create: `client/src/components/widget/TableSkeleton.tsx`

- [ ] **Step 1: Write EmptyState**

Create `client/src/components/widget/EmptyState.tsx`:

```tsx
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

interface Props {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: ReactNode;
}

export function EmptyState({ title, description, actionLabel, onAction, icon }: Props) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-16 text-center">
      {icon}
      <p className="text-sm font-medium text-foreground">{title}</p>
      {description ? (
        <p className="max-w-md text-sm text-muted-foreground">{description}</p>
      ) : null}
      {actionLabel && onAction ? (
        <Button variant="outline" size="sm" onClick={onAction} className="mt-2">
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}
```

- [ ] **Step 2: Write ErrorState**

Create `client/src/components/widget/ErrorState.tsx`:

```tsx
import { Button } from '@/components/ui/button';

interface Props {
  title: string;
  description?: string;
  retryLabel?: string;
  onRetry?: () => void;
}

export function ErrorState({ title, description, retryLabel, onRetry }: Props) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 py-16 text-center">
      <p className="text-sm font-medium text-destructive">{title}</p>
      {description ? (
        <p className="max-w-md text-sm text-muted-foreground">{description}</p>
      ) : null}
      {retryLabel && onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-2">
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}
```

- [ ] **Step 3: Write TableSkeleton**

Create `client/src/components/widget/TableSkeleton.tsx`:

```tsx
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
```

- [ ] **Step 4: Verify build**

Run:
```bash
npm --prefix client run lint
```
Expected: clean.

- [ ] **Step 5: Commit**

```bash
git add client/src/components/widget/EmptyState.tsx client/src/components/widget/ErrorState.tsx client/src/components/widget/TableSkeleton.tsx
git commit -m "add empty error and skeleton presentational components"
```

---

## Task 12: BoostButton

**Files:**
- Create: `client/src/components/widget/BoostButton.tsx`

- [ ] **Step 1: Write the component**

Create `client/src/components/widget/BoostButton.tsx`:

```tsx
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
```

- [ ] **Step 2: Verify build**

Run:
```bash
npm --prefix client run lint
```
Expected: clean.

- [ ] **Step 3: Commit**

```bash
git add client/src/components/widget/BoostButton.tsx
git commit -m "add BoostButton with idle pending boosted states"
```

---

## Task 13: LiveIndicator

**Files:**
- Create: `client/src/components/widget/LiveIndicator.tsx`

- [ ] **Step 1: Write the component**

Create `client/src/components/widget/LiveIndicator.tsx`:

```tsx
import { useEffect, useState } from 'react';
import { useT } from '@/hooks/useT';

interface Props {
  healthy: boolean;
  lastEventAt: number | null;
  freshnessMs?: number;
}

export function LiveIndicator({ healthy, lastEventAt, freshnessMs = 30_000 }: Props) {
  const t = useT();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 10_000);
    return () => window.clearInterval(id);
  }, []);

  const isFresh = lastEventAt !== null && now - lastEventAt < freshnessMs;
  const on = healthy && isFresh;

  return (
    <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
      <span
        aria-hidden="true"
        className={
          'inline-block h-2 w-2 rounded-full ' +
          (on ? 'bg-emerald-500 animate-pulse' : 'bg-muted-foreground/40')
        }
      />
      {on ? t('live.label.on') : t('live.label.off')}
    </span>
  );
}
```

- [ ] **Step 2: Verify build**

Run:
```bash
npm --prefix client run lint
```
Expected: clean.

- [ ] **Step 3: Commit**

```bash
git add client/src/components/widget/LiveIndicator.tsx
git commit -m "add LiveIndicator with self-tick freshness"
```

---

## Task 14: CreatorRow with flash-on-update

**Files:**
- Create: `client/src/components/widget/CreatorRow.tsx`

- [ ] **Step 1: Write the component**

Create `client/src/components/widget/CreatorRow.tsx`:

```tsx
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
```

- [ ] **Step 2: Verify build**

Run:
```bash
npm --prefix client run lint
```
Expected: clean.

- [ ] **Step 3: Commit**

```bash
git add client/src/components/widget/CreatorRow.tsx
git commit -m "add memoized CreatorRow with flash on update"
```

---

## Task 15: CreatorTable with sortable headers

**Files:**
- Create: `client/src/components/widget/CreatorTable.tsx`

- [ ] **Step 1: Write the component**

Create `client/src/components/widget/CreatorTable.tsx`:

```tsx
import { ChevronDown, ChevronUp, ChevronsUpDown } from 'lucide-react';
import type { Creator } from '@/api/creators';
import { useT } from '@/hooks/useT';
import { useFilters, type SortKey } from '@/hooks/useFilters';
import { CreatorRow } from './CreatorRow';
import { EmptyState } from './EmptyState';

interface Props {
  creators: Creator[];
  campaignId: string;
  onClearFilters: () => void;
}

// Numeric columns default to desc on first click; name defaults to asc.
const defaultDirForKey = (k: SortKey): 'asc' | 'desc' => (k === 'name' ? 'asc' : 'desc');

export function CreatorTable({ creators, campaignId, onClearFilters }: Props) {
  const t = useT();
  const [filters, setFilters] = useFilters();

  const handleSort = (key: SortKey) => {
    if (filters.sortKey !== key) {
      setFilters({ sortKey: key, sortDir: defaultDirForKey(key) });
      return;
    }
    setFilters({ sortDir: filters.sortDir === 'asc' ? 'desc' : 'asc' });
  };

  if (creators.length === 0) {
    return (
      <EmptyState
        title={t('empty.filteredOut.title')}
        actionLabel={t('empty.filteredOut.cta')}
        onAction={onClearFilters}
      />
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full min-w-[720px] text-sm">
        <thead className="bg-muted/50 text-start text-xs uppercase text-muted-foreground">
          <tr>
            <SortableTh
              label={t('table.col.creator')}
              active={filters.sortKey === 'name'}
              dir={filters.sortDir}
              onClick={() => handleSort('name')}
              sticky
            />
            <th className="px-4 py-3 text-start font-medium">{t('table.col.status')}</th>
            <SortableTh
              label={t('table.col.views')}
              active={filters.sortKey === 'views'}
              dir={filters.sortDir}
              onClick={() => handleSort('views')}
            />
            <SortableTh
              label={t('table.col.conversions')}
              active={filters.sortKey === 'conversions'}
              dir={filters.sortDir}
              onClick={() => handleSort('conversions')}
            />
            <SortableTh
              label={t('table.col.rate')}
              active={filters.sortKey === 'conversionRate'}
              dir={filters.sortDir}
              onClick={() => handleSort('conversionRate')}
            />
            <th className="px-4 py-3 text-end font-medium">{t('table.col.action')}</th>
          </tr>
        </thead>
        <tbody>
          {creators.map((c) => (
            <CreatorRow key={c.id} creator={c} campaignId={campaignId} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface SortableThProps {
  label: string;
  active: boolean;
  dir: 'asc' | 'desc';
  onClick: () => void;
  sticky?: boolean;
}

function SortableTh({ label, active, dir, onClick, sticky }: SortableThProps) {
  return (
    <th className={'px-4 py-3 font-medium ' + (sticky ? 'sticky start-0 bg-muted/50' : '')}>
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center gap-1 hover:text-foreground"
      >
        <span>{label}</span>
        {active ? (
          dir === 'asc' ? (
            <ChevronUp className="h-3 w-3" />
          ) : (
            <ChevronDown className="h-3 w-3" />
          )
        ) : (
          <ChevronsUpDown className="h-3 w-3 opacity-50" />
        )}
      </button>
    </th>
  );
}
```

- [ ] **Step 2: Verify build**

Run:
```bash
npm --prefix client run lint
```
Expected: clean.

- [ ] **Step 3: Commit**

```bash
git add client/src/components/widget/CreatorTable.tsx
git commit -m "add CreatorTable with sortable headers and filtered-out empty state"
```

---

## Task 16: FilterBar (search + status multi + slider + lang toggle)

**Files:**
- Create: `client/src/components/widget/FilterBar.tsx`

- [ ] **Step 1: Write the component**

`shadcn/ui`'s `Select` primitive is single-select only. Status multi-select uses Tailwind-styled toggleable badges for simplicity (no extra dep). Search via shadcn `Input`. Min-rate via shadcn `Slider`.

Create `client/src/components/widget/FilterBar.tsx`:

```tsx
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { useT } from '@/hooks/useT';
import { useFilters, STATUSES, type StatusValue } from '@/hooks/useFilters';
import { useLocale } from '@/hooks/useLocale';
import { formatPercent } from '@/lib/format';

export function FilterBar() {
  const t = useT();
  const { lang, setLang } = useLocale();
  const [filters, setFilters] = useFilters();

  const toggleStatus = (s: StatusValue) => {
    const has = filters.status.includes(s);
    const next = has ? filters.status.filter((x) => x !== s) : [...filters.status, s];
    setFilters({ status: next });
  };

  const hasActiveFilters =
    filters.q !== '' ||
    filters.status.length > 0 ||
    filters.minRate > 0;

  const clearAll = () =>
    setFilters({ q: '', status: [], minRate: 0, sortKey: 'conversionRate', sortDir: 'desc' });

  return (
    <div className="flex flex-col gap-4 rounded-lg border bg-card p-4 md:flex-row md:items-end md:gap-6">
      <div className="flex-1">
        <label className="mb-1 block text-xs font-medium text-muted-foreground">
          {t('filters.search.placeholder')}
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={filters.q}
            onChange={(e) => setFilters({ q: e.target.value })}
            placeholder={t('filters.search.placeholder')}
            className="ps-9"
          />
        </div>
      </div>

      <div className="md:w-64">
        <div className="mb-1 text-xs font-medium text-muted-foreground">
          {t('filters.status.label')}
        </div>
        <div className="flex flex-wrap gap-2">
          {STATUSES.map((s) => {
            const active = filters.status.includes(s);
            return (
              <button
                key={s}
                type="button"
                onClick={() => toggleStatus(s)}
                className={
                  'rounded-full border px-3 py-1 text-xs transition-colors ' +
                  (active
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-input bg-background text-foreground hover:bg-muted')
                }
              >
                {t(`status.${s}`)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="md:w-64">
        <div className="mb-1 flex items-center justify-between text-xs font-medium text-muted-foreground">
          <span>{t('filters.minRate.label')}</span>
          <span className="tabular-nums">{formatPercent(filters.minRate, lang)}</span>
        </div>
        <Slider
          value={[filters.minRate]}
          min={0}
          max={0.25}
          step={0.005}
          onValueChange={(v) => setFilters({ minRate: v[0] })}
        />
      </div>

      <div className="flex items-center gap-2">
        {hasActiveFilters ? (
          <Button variant="ghost" size="sm" onClick={clearAll}>
            {t('filters.clear')}
          </Button>
        ) : null}
        <Button
          variant="outline"
          size="sm"
          onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
        >
          {t('lang.toggle')}
        </Button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify build**

Run:
```bash
npm --prefix client run lint
```
Expected: clean.

- [ ] **Step 3: Commit**

```bash
git add client/src/components/widget/FilterBar.tsx
git commit -m "add FilterBar with search status slider and lang toggle"
```

---

## Task 17: CampaignWidget composer

**Files:**
- Create: `client/src/components/widget/CampaignWidget.tsx`

- [ ] **Step 1: Write the composer**

Create `client/src/components/widget/CampaignWidget.tsx`:

```tsx
import { useMemo } from 'react';
import type { Creator, CreatorPatch } from '@/api/creators';
import { useCreators } from '@/hooks/useCreators';
import { useLiveStream } from '@/hooks/useLiveStream';
import { useFilters } from '@/hooks/useFilters';
import { useT } from '@/hooks/useT';
import { applyFilters } from '@/lib/filter';
import { FilterBar } from './FilterBar';
import { CreatorTable } from './CreatorTable';
import { TableSkeleton } from './TableSkeleton';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { LiveIndicator } from './LiveIndicator';

const CAMPAIGN_ID = 'demo';

export function CampaignWidget() {
  const t = useT();
  const query = useCreators(CAMPAIGN_ID);
  const [filters, setFilters] = useFilters();

  const { healthy, lastEventAt } = useLiveStream<Creator, CreatorPatch>(
    ['creators', CAMPAIGN_ID],
    `/api/stream?campaignId=${CAMPAIGN_ID}`,
    (prev, p) => ({
      ...prev,
      views: p.views,
      conversions: p.conversions,
      conversionRate: p.conversionRate,
    }),
  );

  const filtered = useMemo(() => {
    if (!query.data) return [];
    return applyFilters(query.data.creators, filters);
  }, [query.data, filters]);

  const clearAllFilters = () =>
    setFilters({ q: '', status: [], minRate: 0, sortKey: 'conversionRate', sortDir: 'desc' });

  return (
    <main className="min-h-screen bg-background p-6 md:p-8">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t('title')}</h1>
          <p className="text-sm text-muted-foreground">{t('subtitle')}</p>
        </div>
        <LiveIndicator healthy={healthy} lastEventAt={lastEventAt} />
      </header>

      <div className="mb-6">
        <FilterBar />
      </div>

      {query.isPending ? (
        <TableSkeleton rows={8} />
      ) : query.isError ? (
        <ErrorState
          title={t('error.fetch.title')}
          retryLabel={t('error.fetch.retry')}
          onRetry={() => query.refetch()}
        />
      ) : query.data && query.data.creators.length === 0 ? (
        <EmptyState title={t('empty.noCreators')} />
      ) : (
        <CreatorTable
          creators={filtered}
          campaignId={CAMPAIGN_ID}
          onClearFilters={clearAllFilters}
        />
      )}
    </main>
  );
}
```

- [ ] **Step 2: Verify build**

Run:
```bash
npm --prefix client run lint
```
Expected: clean.

- [ ] **Step 3: Commit**

```bash
git add client/src/components/widget/CampaignWidget.tsx
git commit -m "add CampaignWidget composer"
```

---

## Task 18: Wire CampaignWidget into App.tsx

**Files:**
- Modify: `client/src/App.tsx`

- [ ] **Step 1: Replace App.tsx content**

Overwrite `client/src/App.tsx` with:

```tsx
import { CampaignWidget } from '@/components/widget/CampaignWidget';

export default function App() {
  return <CampaignWidget />;
}
```

- [ ] **Step 2: Run both servers and smoke-test**

Run from repo root:
```bash
npm run dev
```
Expected: mock-server logs "Running on http://localhost:4000" + "50 creators seeded"; Vite serves on http://localhost:5173.

Open `http://localhost:5173`. Visually confirm:
- Skeleton briefly shown.
- Table populates with 50 rows sorted by conversion rate desc.
- A row flashes yellow every 2–5 seconds.
- Filter bar visible with search, three status chips, slider, lang toggle.

Stop dev server with Ctrl+C.

- [ ] **Step 3: Commit**

```bash
git add client/src/App.tsx
git commit -m "wire CampaignWidget into App"
```

---

## Task 19: RTL audit + verification checklist

**Files:**
- No code changes expected; fix any failures inline.

- [ ] **Step 1: Grep for non-logical Tailwind spacing classes**

Run from repo root:
```bash
grep -rnE "\b(pl-|pr-|ml-|mr-|left-|right-)[0-9]" client/src --exclude-dir=components/ui
```
Expected: empty output. If any matches appear in `client/src/components/widget/` or `client/src/components/widget/**`, replace with logical equivalents:

| Forbidden | Replace with |
|---|---|
| `pl-N` | `ps-N` |
| `pr-N` | `pe-N` |
| `ml-N` | `ms-N` |
| `mr-N` | `me-N` |
| `left-N` | `start-N` |
| `right-N` | `end-N` |
| `text-left` | `text-start` |
| `text-right` | `text-end` |

After fixing, re-run grep to confirm empty.

- [ ] **Step 2: Run the manual verification checklist**

Start dev server (`npm run dev` from repo root, keep running) and open `http://localhost:5173`. Step through each item from the spec's "Manual verification checklist":

1. Hard reload → skeleton shows, table populates, default sort = rate desc.
2. Type in search → URL `?q=...` updates, list filters live.
3. Multi-select status chips → URL `?status=live,completed`, list filters.
4. Drag min-rate slider → URL `?minRate=0.05`, history not polluted (browser back button doesn't step every drag tick).
5. Click column header → URL `?sort=views.desc`, table re-sorts.
6. Copy full URL → paste in incognito tab → state restored.
7. Wait 5s → row flashes yellow on SSE patch, only that row, no full-table flicker.
8. Click Boost → spinner → "Boosted" badge optimistically. Repeat ~10 boosts to trigger the 30% failure path: row reverts, error toast appears.
9. Restart `mock-server` mid-session (Ctrl+C, then `npm --prefix mock-server run dev`) → "Live" dot goes gray, no toast spam, reconnects automatically once server is back.
10. Click language toggle → `dir` flips to `rtl`, column order flips visually, all spacing mirrors, numbers stay readable. Toggle back.
11. Filter to zero results (e.g. set `minRate` to max) → empty state appears with "Clear filters" CTA that resets state.
12. Stop `mock-server`, refresh page → fetch error state with Retry button. Start server again, click Retry → data loads.
13. Narrow window to ~700px → horizontal scroll appears, Creator column stays sticky at the leading edge.

If any step fails, fix the issue in the relevant component before continuing.

- [ ] **Step 3: Final lint**

Run:
```bash
npm --prefix client run lint
```
Expected: clean.

- [ ] **Step 4: Commit any fixes**

If Step 1 or Step 2 required changes:
```bash
git add client/src
git commit -m "fix rtl spacing and verification issues"
```

If no fixes were needed, skip the commit.

---

## Task 20: README submission notes + AI-workflow artifacts

**Files:**
- Modify: `README.md`
- Verify: `docs/superpowers/specs/2026-05-21-campaign-performance-widget-design.md` already committed (Task 21 will commit if not).
- Verify: `docs/superpowers/plans/2026-05-21-campaign-performance-widget.md` already committed (Task 21 will commit if not).
- Optionally: create `docs/ai-workflow/prompts.md` if the engineer used a separate prompt log during execution.

- [ ] **Step 1: Append submission notes to README**

Open `README.md` and append at the end (after the final "Good luck." line):

```markdown
---

## Submission notes

### What I built

Campaign Performance widget meeting all six brief requirements:

1. **Creator table** — name + handle, status badge, views, conversions, conversion rate, Boost. Click any numeric column header to sort. Default sort = conversion rate desc.
2. **Filter bar** — search, multi-select status chips, min-rate slider. All filter + sort state lives in the URL via `nuqs` and is fully shareable.
3. **Live updates** — SSE merges into the TanStack Query cache by `creatorId`; only the patched row re-renders (memoized `CreatorRow`) and flashes briefly to surface the change.
4. **Boost** — optimistic via `useMutation` `onMutate`/`onError`. 409 ("already boosted") is special-cased — no rollback, info toast, refetch. 500 rolls back and toasts error.
5. **Empty / loading / error** — covered for initial fetch, filtered-to-zero, empty campaign, SSE drop, and boost failure.
6. **Arabic + English** — `dir` + Tailwind logical properties, custom `useT` hook, dictionaries in `client/src/i18n/`. Language persists in the URL (`?lang=ar`) so links are shareable in either locale.

### Three most interesting decisions

1. **URL as filter store via `nuqs`** — instead of Zustand/component state. Filters, sort, and language are all shareable. Search input has a 250ms throttle on the URL write so typing doesn't thrash `history.replaceState`.
2. **SSE patches `setQueryData`, never invalidates** — keeps the optimistic boost flag intact across stream ticks, since the SSE merge only touches `views/conversions/conversionRate`. No race between live updates and in-flight boost mutations.
3. **Real RTL, not faked** — strict logical-property discipline (`ps-*`, `pe-*`, `start-*`, `end-*`), enforced by a grep step in the verification checklist. Numbers use `Intl.NumberFormat` with western digits in both locales for finance readability.

### Stack additions on top of the starter

- `nuqs` — URL state for filters/sort/lang. No router dep.

### What I'd do next

- Add a `vitest` suite around `lib/filter.ts` and the merge function in `useLiveStream`.
- Pagination or virtualization for campaigns at the 100-creator upper bound (currently unpaginated, fine for 50–100).
- Row-level loading shimmer when a boost is in-flight on a row.
- Sparkline column showing the last ~30s of `views` deltas for live creators.
- A short server-side guard returning 410 if SSE has been silent for >60s, surfaced as a more explicit "stream stale" affordance.

### AI workflow artifacts

- `CLAUDE.md` — locked architecture decisions used as Claude Code's project rules.
- `docs/superpowers/specs/2026-05-21-campaign-performance-widget-design.md` — the design spec Claude generated and I approved.
- `docs/superpowers/plans/2026-05-21-campaign-performance-widget.md` — the bite-sized implementation plan Claude wrote and then executed.
- `docs/ai-workflow/prompts.md` — additional reusable prompts (if present).
```

- [ ] **Step 2: Verify**

Run from repo root:
```bash
npm --prefix client run lint
```
Expected: clean.

Open `README.md` in a previewer and confirm Markdown renders correctly.

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "add submission notes to README"
```

---

## Task 21: Final commit + tag the submission SHA

**Files:**
- None.

- [ ] **Step 1: Confirm all design + plan docs are committed**

Run:
```bash
git status
git log --oneline | head -25
```
Expected: working tree clean. Among the recent commits, both of these should be present:
- "add campaign widget design spec" (or similar)
- A commit covering `docs/superpowers/plans/2026-05-21-campaign-performance-widget.md`

If the plan file is not yet committed:
```bash
git add docs/superpowers/plans/2026-05-21-campaign-performance-widget.md
git commit -m "add campaign widget implementation plan"
```

If the spec file is not yet committed:
```bash
git add docs/superpowers/specs/2026-05-21-campaign-performance-widget-design.md
git commit -m "add campaign widget design spec"
```

- [ ] **Step 2: Print the submission commit SHA**

Run:
```bash
git rev-parse HEAD
```
Expected: a 40-char SHA. Note it — this is the SHA to submit per the brief.

- [ ] **Step 3: Push to GitHub**

(Only run if the engineer has a remote configured and the user has approved pushing.)

```bash
git push origin main
```
Expected: branch updated on the remote.

---

## Task 22 (optional, only if time remains): Add vitest + one unit test

**Files:**
- Modify: `client/package.json`
- Create: `client/vitest.config.ts`
- Create: `client/src/lib/filter.test.ts`

- [ ] **Step 1: Install vitest**

Run:
```bash
npm --prefix client install -D vitest @vitest/ui
```

- [ ] **Step 2: Add vitest config**

Create `client/vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    environment: 'node',
  },
});
```

- [ ] **Step 3: Add test script to package.json**

In `client/package.json`, add to `"scripts"`:

```json
"test": "vitest run"
```

- [ ] **Step 4: Write the test**

Create `client/src/lib/filter.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { applyFilters } from './filter';
import type { Creator } from '@/api/creators';
import type { FiltersState } from '@/hooks/useFilters';

const mk = (over: Partial<Creator>): Creator => ({
  id: 'creator_001',
  name: 'Anna Adams',
  handle: '@anna',
  postStatus: 'live',
  views: 1000,
  conversions: 50,
  conversionRate: 0.05,
  boosted: false,
  ...over,
});

const baseFilters: FiltersState = {
  q: '',
  status: [],
  minRate: 0,
  sortKey: 'conversionRate',
  sortDir: 'desc',
};

describe('applyFilters', () => {
  it('filters by case-insensitive name and handle substring', () => {
    const list = [mk({ id: 'a', name: 'Anna' }), mk({ id: 'b', name: 'Ben' })];
    expect(applyFilters(list, { ...baseFilters, q: 'an' }).map((c) => c.id)).toEqual(['a']);
  });

  it('filters by status set (empty means all)', () => {
    const list = [
      mk({ id: 'a', postStatus: 'live' }),
      mk({ id: 'b', postStatus: 'completed' }),
    ];
    expect(applyFilters(list, { ...baseFilters, status: ['completed'] }).map((c) => c.id)).toEqual([
      'b',
    ]);
    expect(applyFilters(list, baseFilters).map((c) => c.id)).toEqual(['a', 'b']);
  });

  it('filters by minRate', () => {
    const list = [
      mk({ id: 'a', conversionRate: 0.01 }),
      mk({ id: 'b', conversionRate: 0.1 }),
    ];
    expect(applyFilters(list, { ...baseFilters, minRate: 0.05 }).map((c) => c.id)).toEqual(['b']);
  });

  it('sorts numeric descending by default', () => {
    const list = [
      mk({ id: 'a', views: 100 }),
      mk({ id: 'b', views: 500 }),
      mk({ id: 'c', views: 300 }),
    ];
    expect(
      applyFilters(list, { ...baseFilters, sortKey: 'views', sortDir: 'desc' }).map((c) => c.id),
    ).toEqual(['b', 'c', 'a']);
  });

  it('sorts by name via localeCompare', () => {
    const list = [mk({ id: 'a', name: 'Bob' }), mk({ id: 'b', name: 'Anna' })];
    expect(
      applyFilters(list, { ...baseFilters, sortKey: 'name', sortDir: 'asc' }).map((c) => c.id),
    ).toEqual(['b', 'a']);
  });
});
```

- [ ] **Step 5: Run test**

Run:
```bash
npm --prefix client run test
```
Expected: all 5 tests pass.

- [ ] **Step 6: Commit**

```bash
git add client/package.json client/package-lock.json client/vitest.config.ts client/src/lib/filter.test.ts
git commit -m "add vitest with filter unit tests"
```

---

## Notes for the executing engineer

- **No `cd` between tasks.** Use `npm --prefix client …` everywhere.
- **Restart `mock-server` after editing `mock-server/server.js` or `seed.js`.** No hot reload (CLAUDE.md).
- **Vite picks the next free port if 5173 is busy.** Check terminal output.
- **`tsconfig.json` has `noUnusedLocals: false`** — `tsc` won't catch dead vars. Delete unused imports/locals as you go.
- **Don't touch `client/src/components/ui/`** — those are shadcn primitives; their internal `right-*`/`left-*` usage is acceptable. The RTL grep in Task 19 excludes that directory.
- **`CLAUDE.md` rule:** don't commit unless explicitly asked. The commit steps in this plan ARE that explicit ask — execute them.
