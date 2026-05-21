# Prompts used

Trigger prompts I pasted into Claude Code. Superpowers' auto-generated brainstorm/plan docs are in this folder separately.

## 1. Brainstorm trigger

> Build the Expin campaign performance widget. Check requirements in @docs/expin-take-home-task-final.pdf Architecture decisions in CLAUDE.md are locked. Brainstorm UX, edge cases, scope.

## 2. Brainstorm — clarifying-question answers (menu picks)

Claude asked five single-select questions. My picks, verbatim from the option labels:

1. **Time budget / ambition level** → `Solid (~6h, Recommended)`
2. **Live update visual feedback** → `Subtle row flash (Recommended)` (preview: row gets brief yellow→fade background tint on SSE patch)
3. **Table sorting scope** → `Click column headers to sort (Recommended)`
4. **Language toggle persistence + AR digits** → `URL ?lang=ar + western digits (Recommended)`
5. **Mobile / narrow-screen behavior** → `Desktop-first table, scroll on mobile (Recommended)`

## 3. Spec review — section-by-section feedback

> 2 things:
>
> useLiveStream should take queryKey as a param, not hardcode it. keeps it reusable and the key stays with useCreators
>
> drop the error state on BoostButton. toast handles errors, button just reverts to idle. idle/pending/boosted is enough
>
> rest looks right

(section 3, URL state schema — redirect to nuqs)

> use nuqs for url state

(section 4, SSE patcher — flag the JSON.stringify-in-deps pattern)

> json.stringify in deps does not seem safe. use spread on queryKey instead?

Approved remaining sections (2, 5, 6, 7, 8) without changes.

## 4. Spec inline-fix request before approval

> 2 fixes
>
> - useBoost doesn't distinguish 409 from 500.
> - add .withOptions to the q parser in the useFilters code block. it's described but missing from the code. will get missed during implementation.

## 5. Spec approval

> approved.

## 6. Plan execution

> commit the docs first then go with subagents

## 7. Post-submission tuning

Test plan + perf polish after the submission SHA was pushed.

> write a manual testing plan. cover all use cases. make sure tests are according to the implementation and there are no inconsistencies.

> on sse I see renders on filterbar and some table header cells. please see what's going on and fix it.

> when updating a filter like typing text, using slider or clicking on the status badge in the filter bar rerenders the whole filter bar and each filter component inside it. please fix it. on a filter update the rest of the filters should not re-render.

> clear filter button shifts layout when it becomes visible. fix it.

> how long after starting mock server does the indicator go from connecting to live again?

> after starting the mock server again the indicator still stuck in reconnecting state. and the rows are not updating for minutes. find the problem and let me know what is causing the issue before fixing.
