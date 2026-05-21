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

(approving section 2, data flow)

> yes, keep going

(section 3, URL state schema — redirect to nuqs)

> use nuqs for url state

(approving section 3 revised)

> yes

(section 4, SSE patcher — flag the JSON.stringify-in-deps pattern)

> json.stringify in deps does not seem safe. use spread on queryKey instead?

(approving section 4 revised, then sections 5–8 in turn)

> yes

> yes

> yes

> yes

> yes

## 4. Spec inline-fix request before approval

> 2 fixes
>
> - useBoost doesn't distinguish 409 from 500.
>
> - add .withOptions to the q parser in the useFilters code block. it's described but missing from the code. will get missed during implementation.

## 5. Spec approval

> approved.

## 6. Plan execution

> commit the docs first then go with subagents

## 7. Submission-prep menu picks

Claude asked two questions before the final SHA. My picks:

1. **Stage docs/ai-workflow/prompts.md before final SHA?** → `Commit it (Recommended)`, with the inline note:
   > update docs/ai-workflow/prompts.md with every prompt I sent you across this build. chronological, verbatim, no cleanup. group by phase: brainstorm, spec review, plan review, execution. include the trigger prompts and the inline fixes I sent (the 409 + throttleMs ones, the useLiveStream queryKey one, etc.) then wait for me to approve before pushing.
2. **Push to origin/main after final commit?** → `Push now (Recommended)` (held pending approval per the inline note above)
