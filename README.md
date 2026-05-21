# Expin — Campaign Performance Widget (Take-Home Starter)

This is the starter for the Expin Product Engineer (Merchant Web) take-home task.

The task brief was sent to you separately. This README covers **setup only**.

---

## Before you start

You received this as a zip file. To work on the task:

1. **Unzip it somewhere on your machine.**
2. **Create a new GitHub repo** under your account (public, or private with our reviewer invited — username will be sent separately).
3. **Initialize git inside the unzipped folder and push to your new repo:**

```bash
cd expin-campaign-widget-starter
git init
git add .
git commit -m "Initial commit from starter"
git remote add origin <your-new-repo-url>
git push -u origin main
```

From here, commit and push as you build. When you submit, you'll send us the repo URL and the commit SHA you want graded.

---

## What's in here

- `client/` — React 18 + Vite + TypeScript + Tailwind + Shadcn/ui + TanStack Query + Zustand. Empty scaffold; you build the widget here.
- `mock-server/` — Node + Express. Three endpoints (creators list, SSE stream, boost). Runs locally on your machine. **No connection to any Expin infrastructure.**
- Root `package.json` — runs both with one command.

---

## Setup

```bash
# Install dependencies for root, client, and server
npm install
npm --prefix client install
npm --prefix mock-server install

# Run both client and server (in two terminals or via the root script)
npm run dev
```

Then open `http://localhost:5173`. The mock API runs on `http://localhost:4000`.

If port 5173 is already in use, Vite will pick the next available port — check your terminal output for the actual URL.

If you'd rather run them separately:

```bash
# Terminal 1
npm --prefix mock-server run dev

# Terminal 2
npm --prefix client run dev
```

---

## Mock API

The mock server in `mock-server/` ships three endpoints. **All data is fake, generated locally with Faker.js.** No network calls leave your machine.

### `GET /creators?campaignId=demo`

Returns a list of 50 creators with current performance metrics.

Response shape:

```ts
{
  campaignId: string;
  creators: Array<{
    id: string;
    name: string;
    handle: string;
    postStatus: 'pending' | 'live' | 'completed';
    views: number;
    conversions: number;
    conversionRate: number; // 0.0 — 1.0
    boosted: boolean;
  }>;
}
```

### `GET /stream?campaignId=demo`

Server-Sent Events stream. Pushes a metric update every 2–5 seconds.

**Updates only fire for creators with `postStatus === 'live'`.** Pending and completed creators stay frozen. If no creators are currently live, the stream sends keepalive comments every 15s but no data events — this is expected, not a bug.

Each data event is JSON of shape:

```ts
{
  creatorId: string;
  views: number;
  conversions: number;
  conversionRate: number;
}
```

Connect with `EventSource` or any SSE library. The stream stays open until you disconnect.

### `POST /creators/:id/boost`

Marks a creator as boosted. Randomly **succeeds (70%) or fails (30%)** after 1–3 seconds of simulated latency.

On success, returns `{ ok: true, creator: { ...updated } }`. On failure, returns HTTP 500 with `{ ok: false, error: 'string' }`.

If a creator is already boosted, the endpoint returns HTTP 409 with `{ ok: false, error: 'Creator is already boosted' }` — your UI should prevent re-clicking once a boost succeeds.

---

## Tech you have available

The client comes pre-configured with:

- **React 18 + Vite + TypeScript** — Vite dev server, HMR works.
- **Tailwind CSS** — configured with Shadcn CSS variables.
- **Shadcn/ui** — `button`, `input`, `badge`, `select`, `slider`, `sonner` (toaster), `skeleton` are pre-installed in `client/src/components/ui/`. Add more with `npx shadcn@latest add <component>`.
- **TanStack Query** — `QueryClientProvider` is wired up in `main.tsx`. You decide the cache strategy.
- **Zustand** — installed. Create stores as you need them.

What's **not** decided for you:

- The state architecture (you choose what lives in TanStack Query vs Zustand vs URL).
- The streaming integration approach (you choose).
- The folder structure inside `src/` (organize as you would on a real project).
- Whether you use React Hook Form for the filter bar, or roll your own, or use URL state directly.

---

## Reminders

- Submission requires a **GitHub repo + commit SHA + Loom + AI workflow artifacts**. See the task brief for the full list.
- The task brief specifies time, scope, and what we evaluate. This README is setup only.
- Reply to the task email with questions. Aim for one batched question rather than a stream — we're fast but not instant.

Good luck.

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
