# Manual test plan — Campaign Performance widget

Covers every brief requirement and the edge cases the spec calls out. Run top-to-bottom; each section is independent so you can re-run individual checks.

## Setup

```bash
npm run install:all   # one-time
npm run dev           # mock-server :4000 + vite :5173 in parallel
```

Open the URL Vite prints (usually `http://localhost:5173`; falls back to next free port). All test URLs below assume `:5173` — substitute if different.

**Reset between runs:** mock-server keeps boost flags and live-stream deltas in memory. Restart it (`Ctrl+C` in its pane, then `npm --prefix mock-server run dev`) to get back to seeded state. Vite needs no restart.

---

## 1. Initial load (loading → data)

| # | Step | Expected |
|---|---|---|
| 1.1 | Hard reload `http://localhost:5173/` | Skeleton rows appear for ~200–500ms, then 50-row table renders |
| 1.2 | No filters in URL | Default sort = conversion rate desc (top row has highest rate) |
| 1.3 | Header reads "Campaign Performance" + subtitle | EN locale, LTR |
| 1.4 | Live indicator next to title | Gray "Reconnecting" briefly, flips green "Live" within ~5s of first SSE message |
| 1.5 | DevTools → Network tab: one `creators?campaignId=demo` request + one `stream?campaignId=demo` EventSource | Both 200 |

---

## 2. Default sort and column-click sort

| # | Step | Expected |
|---|---|---|
| 2.1 | On fresh load, top row's conv rate | Highest in table |
| 2.2 | Click **Views** header | URL becomes `?sortKey=views&sortDir=desc`; rows reorder by views desc; chevron-down appears next to "Views" |
| 2.3 | Click **Views** again | URL `?sortKey=views&sortDir=asc`; rows flip to ascending; chevron flips up |
| 2.4 | Click **Conversions** header | URL `?sortKey=conversions&sortDir=desc` (new column = desc by default); rows reorder |
| 2.5 | Click **Creator** header | URL `?sortKey=name&sortDir=asc` (name defaults to asc, not desc); rows alphabetize |
| 2.6 | Click **Creator** again | URL `?sortKey=name&sortDir=desc`; reverse alphabetical |
| 2.7 | Click **Conv. rate** header | URL drops `sortKey`/`sortDir` (back to defaults); chevron-down on Conv. rate |
| 2.8 | Status column header | NOT sortable (no chevron, no click handler) |
| 2.9 | Action column header | NOT sortable |

---

## 3. Search filter

| # | Step | Expected |
|---|---|---|
| 3.1 | Type a creator name fragment in search box | List filters live as you type |
| 3.2 | Match against handle: type part of a `@handle` (without `@`) | Matches by handle too |
| 3.3 | Check URL ~250ms after each keystroke | URL updates to `?q=<term>` (throttled, not on every key) |
| 3.4 | Type 5 chars fast, then press browser back once | Browser back does NOT step through every keystroke — at most one history step (filter writes use `replace`, not `push`) |
| 3.5 | Search with all-uppercase | Case-insensitive match (lowercase string in URL, still matches) |
| 3.6 | Clear search | URL drops `?q=` segment; list returns to full set |

---

## 4. Status filter (multi-select chips)

| # | Step | Expected |
|---|---|---|
| 4.1 | Click **Live** chip | URL `?status=live`; only `live` rows visible; chip turns solid (primary color) |
| 4.2 | Click **Completed** chip | URL `?status=live,completed`; both statuses visible |
| 4.3 | Click **Live** again | URL `?status=completed`; live rows hidden |
| 4.4 | Click **Completed** again | URL drops `?status=` entirely; all rows visible (empty array = "all") |
| 4.5 | Manually edit URL to `?status=pending,bogus` | `bogus` silently dropped (nuqs allowlist); only `pending` rows show |

---

## 5. Min conversion rate slider

| # | Step | Expected |
|---|---|---|
| 5.1 | Drag slider to ~10% | URL `?minRate=0.1` (or close); label shows "10.0%"; rows with rate < 10% hidden |
| 5.2 | Drag during interaction | URL updates live (no debounce on slider) |
| 5.3 | Drag rapidly back and forth | Browser history does NOT accumulate one entry per movement (replace history) |
| 5.4 | Drag to max (25%) | Many rows hidden; **empty state** appears: "No creators match these filters" + "Clear filters" CTA |
| 5.5 | Click "Clear filters" | URL drops all filter params; table returns to default state |

---

## 6. URL sharing

| # | Step | Expected |
|---|---|---|
| 6.1 | Apply: search="an", status=live, minRate=0.05, sort by views desc, lang=en | URL contains: `q=an`, `status=live`, `minRate=0.05`, `sortKey=views`, `sortDir=desc` (param order is not significant) |
| 6.2 | Copy entire URL | — |
| 6.3 | Paste in incognito / new tab | Page loads with all filters pre-applied; same rows visible in same order |
| 6.4 | Same again with `&lang=ar` appended | Loads in Arabic, RTL, with filters preserved |

---

## 7. Live updates (SSE patching)

| # | Step | Expected |
|---|---|---|
| 7.1 | Watch table without interacting for 30s | Rows flash brief yellow background (~600ms) on each update |
| 7.2 | Only **live** rows ever flash | Pending/completed rows stay frozen |
| 7.3 | Numbers (views/conversions/rate) on a flashing row change | Update happens, no row jump unless sort is by that column |
| 7.4 | Sort by views desc, then watch | Rows may reorder as views grow on live creators; reorder is from the underlying sort, not a re-render glitch |
| 7.5 | Open DevTools → Performance → record 10s | Only the patched row re-renders (other rows skip re-render — visible via React DevTools "Highlight Updates" if installed) |
| 7.6 | Boost a row, then wait for its next SSE tick | Row's "Boosted" badge stays — SSE merge does not clobber `boosted=true` |

---

## 8. Boost action — happy path

| # | Step | Expected |
|---|---|---|
| 8.1 | Click **Boost** on any row | Button immediately shows spinner + "Boosting…" (optimistic optimistic state, no waiting for server) |
| 8.2 | Wait 1–3s | On success (70%): button replaced by gray "Boosted" badge, green toast "Creator boosted" appears top-right |
| 8.3 | Try clicking the badge | Not interactive (it's a Badge, not a Button) |
| 8.4 | Hard reload | Boosted state persists (server has it now); badge re-appears for boosted creators |

---

## 9. Boost action — failure path (30% of the time)

| # | Step | Expected |
|---|---|---|
| 9.1 | Click Boost; if it succeeds, restart mock-server and pick another row | — |
| 9.2 | Repeat boosting until a failure hits (red toast "Boost failed — try again") | Spinner disappears; button reverts to "Boost"; badge does NOT appear |
| 9.3 | Try the same row again | Should re-fire; eventually succeeds |

---

## 10. Boost — 409 already boosted (two-tab race)

| # | Step | Expected |
|---|---|---|
| 10.1 | Open the widget in **two browser tabs** at the same URL | Both tabs show identical state |
| 10.2 | In tab A, boost a row; wait for "Boosted" badge | Tab A shows badge |
| 10.3 | In tab B (without reloading), click Boost on the same row | Tab B's button briefly shows spinner, then a blue/info toast "Creator is already boosted", and the row updates to the badge state |
| 10.4 | No red error toast in tab B | Code distinguishes 409 from 500 |
| 10.5 | Tab B's table refetches after the 409 (silent) | Other fields (views/conversions) update to match server state |

---

## 11. Empty / loading / error surfaces

| # | Step | Expected |
|---|---|---|
| 11.1 | **Loading:** hard reload | Skeleton block: 8 grey rows using a fixed 6-column grid (not the live table's column widths, but visually close) for ~200–500ms |
| 11.2 | **Filtered-to-zero:** drag minRate to max | `<EmptyState>` with "No creators match these filters" + "Clear filters" button |
| 11.3 | Click "Clear filters" from the empty state | All filter params drop; rows reappear |
| 11.4 | **Fetch error:** kill mock-server, then hard reload page | `<ErrorState>` "Couldn't load creators" + "Retry" button |
| 11.5 | Click "Retry" while server still down | Same error state |
| 11.6 | Restart mock-server, click "Retry" | Data loads |
| 11.7 | **SSE drop during session:** with the widget open, kill mock-server | Live indicator turns gray "Reconnecting" almost immediately (EventSource `onerror` fires within ~1s of the kill); no error toast spam |
| 11.8 | Restart mock-server | Indicator flips back to green within ~5s of next message arriving |
| 11.8b | **No-events idle:** filter `?status=pending` (no `live` creators) and wait 30s | Indicator stays gray "Reconnecting" — stream is healthy but freshness window (30s) has lapsed; self-tick every 10s recomputes |
| 11.9 | **Empty campaign** (hard to reach with seeded 50): skip or simulate by editing `mock-server/seed.js` `generateCreators(50)` → `generateCreators(0)`, restart server | EmptyState "No creators in this campaign yet" (no CTA) |

---

## 12. Locale toggle and RTL parity

| # | Step | Expected |
|---|---|---|
| 12.1 | Click **العربية** button (top-right of filter bar) | URL gets `?lang=ar`; whole UI flips |
| 12.2 | `<html>` attribute check via DevTools | `dir="rtl"` and `lang="ar"` |
| 12.3 | Table columns | Visually flipped — Creator column moves to the right edge; Action column to the left edge |
| 12.4 | Search input | Search icon moves to the right (logical start in RTL); placeholder text in Arabic |
| 12.5 | All labels | Arabic text (title, subtitle, filter labels, column headers, status badges) |
| 12.6 | Numbers | Western digits (42,500) NOT Arabic-Indic (٤٢٬٥٠٠); thousand separator may differ slightly (en-AE locale) |
| 12.7 | Percent | "%" symbol position correct for the locale |
| 12.8 | Slider | Thumb at expected position; drag direction matches RTL reading order |
| 12.9 | Click a status chip | Behavior identical to LTR |
| 12.10 | Boost a row in AR | "تعزيز" → spinner with "جارٍ التعزيز…" → "تم التعزيز" badge; toast in Arabic |
| 12.11 | Click language button again (now reads "English") | URL drops `?lang=ar`; UI flips back to LTR |
| 12.12 | Browser back after toggling | Returns to previous language (lang uses `push` history, not `replace`) |
| 12.13 | Apply filters then toggle language | Filters preserved across locale switch |

---

## 13. RTL CSS discipline (developer check)

```bash
grep -rnE "\b(pl-|pr-|ml-|mr-|left-|right-)[0-9]" client/src --exclude-dir=ui
grep -rnE "\btext-(left|right)\b" client/src --exclude-dir=ui
```

Expected: both empty. Any match outside `client/src/components/ui/` is a bug — replace with logical equivalent (`ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`, `end-*`, `text-start`, `text-end`).

---

## 14. Responsive / narrow viewport

| # | Step | Expected |
|---|---|---|
| 14.1 | Resize browser window to ~700px wide | Filter bar wraps from row → column layout |
| 14.2 | Table | Horizontal scroll appears; min-width 720px preserved |
| 14.3 | Creator column | Sticky to leading edge as you scroll the table horizontally (LTR: left; RTL: right) |
| 14.4 | All other columns | Scroll past as expected |
| 14.5 | Boost button at narrow widths | Still clickable; doesn't overflow row |

---

## 15. Keyboard accessibility (light pass)

| # | Step | Expected |
|---|---|---|
| 15.1 | Tab through the page | Focus order: search → status chips (each focusable) → slider → clear filters (if visible) → language toggle → column headers (sortable ones) → boost buttons (per row) |
| 15.2 | Enter / Space on a sortable column header | Triggers sort |
| 15.3 | Arrow keys on slider | Adjusts minRate by step (0.5%) |
| 15.4 | Enter / Space on a Boost button | Fires the boost |
| 15.5 | Esc | No-op (no modals to dismiss) |

---

## 16. State persistence smoke checks

| # | Step | Expected |
|---|---|---|
| 16.1 | Apply filters, hard reload | Filters preserved via URL |
| 16.2 | Apply filters, open same URL in private window | Filters preserved (URL is source of truth, not localStorage) |
| 16.3 | Clear all filters, refresh | URL is clean (`/` only), defaults restored |

---

## 17. Type / lint smoke check (developer)

```bash
npm --prefix client run lint   # tsc --noEmit
```

Expected: zero output, exit code 0.

---

## 18. Performance — no full re-renders on SSE tick

| # | Step | Expected |
|---|---|---|
| 18.1 | Install React DevTools, enable "Highlight updates when components render" | — |
| 18.2 | Watch for 30s without interacting | Only individual `CreatorRow` instances highlight on each SSE patch — not the whole table, not the FilterBar, not the header |
| 18.3 | After a boost | Only the boosted row + Toaster highlight, nothing else |

---

## Items NOT in scope (call out explicitly if anyone asks)

- Pagination / virtualization (50–100 creators fine without).
- Card layout on mobile (table + horizontal scroll instead).
- Dark mode toggle (Tailwind dark variants exist but no UI toggle).
- Arabic-Indic digits (٤٢ format); deliberately use western digits in both locales.
- Animated number tick (CountUp style); used silent swap + row flash instead.
- Multi-campaign view; `campaignId=demo` is hardcoded.
- Real test suite; manual test plan + chrome-devtools MCP are the verification artifact.
