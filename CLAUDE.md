# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Take-home starter for Expin Product Engineer (Merchant Web) role. Candidate builds a "Campaign Performance" widget in `client/` against the bundled local mock API in `mock-server/`. No real Expin infra is involved. Full task brief lives in `docs/expin-take-home-task-final.pdf`.

## Commands

Run from repo root:

```bash
npm run install:all        # installs root, client, mock-server
npm run dev                # runs mock-server (4000) + client (5173) concurrently
```

Per-package:

```bash
npm --prefix client run dev      # Vite dev server
npm --prefix client run build    # tsc + vite build
npm --prefix client run lint     # tsc --noEmit (no ESLint configured)
npm --prefix mock-server run dev # node server.js (no nodemon)
```

No test runner is wired up. If adding one, pick it deliberately — the brief grades the candidate's choice.

## Architecture

Two-package workspace, no monorepo tooling (no workspaces field, no Turbo). Root `package.json` only orchestrates `concurrently`.

- `client/` — React 18 + Vite + TS + Tailwind + shadcn/ui + TanStack Query + Zustand. Empty scaffold (`App.tsx` is a placeholder). `main.tsx` wires `QueryClientProvider` (no refetch on focus, retry: 1) and Sonner toaster. Path alias `@/*` → `client/src/*`.
- `mock-server/` — Single-file Express app (`server.js`) + Faker seed (`seed.js`). In-memory store; resets on restart. Faker seeded with `42` so every fresh boot has identical starting data.
- `docs/` — Task brief PDF only.

### Mock API contract (critical — UI must match exactly)

Base URL: `http://localhost:4000`. Vite proxies `/api/*` → mock-server with the `/api` prefix stripped, so `fetch('/api/creators')` works without CORS.

- `GET /creators?campaignId=demo` — 200–500ms artificial latency. Returns `{ campaignId, creators: Creator[] }`.
- `GET /stream?campaignId=demo` — SSE. Sends `: connected` immediately, `: keepalive` every 15s, and a `data:` event every 2–5s **only for `postStatus === 'live'` creators**. If no creators are live, the stream stays open with only keepalives — that's expected, not a bug.
- `POST /creators/:id/boost` — 1–3s latency, **70% success / 30% 500 error**. Returns 409 if already boosted. UI must prevent re-clicking after success.

`Creator` shape and SSE payload shape are documented in `README.md`. SSE event payload is partial (`creatorId`, `views`, `conversions`, `conversionRate`) — merge into the cached list, don't replace.

### State decisions — locked

- Filters → URL query params. Not Zustand, not component state.
- SSE → TanStack Query `setQueryData` patching. Never invalidation.
- Optimistic boost → `useMutation` `onMutate` + `onError` rollback.
- RTL → `dir` attribute + Tailwind logical properties (`ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`, `end-*`). No `rtl:` variants.
- i18n → custom `useT` hook + en.json/ar.json. No react-i18next.

## shadcn/ui

Pre-installed components in `client/src/components/ui/`: `badge`, `button`, `input`, `select`, `slider`, `skeleton`, plus `sonner` toaster (mounted in `main.tsx`). Add more with `npx shadcn@latest add <component>` from `client/`. Base color: `slate`. CSS variables enabled.

## MCP

`.mcp.json` registers `chrome-devtools-mcp` — available for browser-driven verification of the widget.

## Gotchas

- The mock-server has no hot reload; restart it after editing `server.js` or `seed.js`.
- All boost state and live-stream mutations are in-memory only. A server restart resets to seed state.
- Vite picks the next free port if 5173 is taken — check terminal output.
- `tsconfig.json` has `noUnusedLocals: false` and `noUnusedParameters: false` — don't rely on tsc to catch dead vars.
