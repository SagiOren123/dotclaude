# Reviewer Prompts

Fill every `{PLACEHOLDER}` from the derived git state before pasting. Cold = `general-purpose`; warm = `fork`. Launch both in parallel.

## Cold prompt

```
Independent COLD review. You have NO prior context — derive everything from the spec and the diff. Be skeptical and specific.

Spec: {SPEC_PATH}
Changes: run `{DIFF_CMD}` (branch {BRANCH}); files under {SCOPE}.
Compare against: {REFERENCE — sibling code/pattern to match, or "n/a"}.

Check and report issues by severity (CRITICAL/HIGH/MEDIUM/LOW):
1. Factual accuracy — verify every version/API/tool claim against PRIMARY sources (WebSearch/WebFetch). Flag anything overstated or wrong.
2. Correctness — re-run the relevant tests/lint/build/type-check yourself; report what passed/failed.
3. Internal consistency — links resolve, references exist, nothing contradicts.
4. Spec conformance — does the diff do what the spec asked; note drift.
5. Real bugs / inverted examples / strawmen.

Output: findings grouped by severity, each with file:line + the fix. List only problems (plus a short list of top claims you verified as accurate). End with a one-line verdict: ship as-is / ship with fixes / rework.
```

## Warm prompt

```
Harsh senior WARM review. You are a fork of the conversation that built this change, so you already hold what was built, which decisions were settled, and what has been verified — skip re-deriving and go straight to higher-order judgment. A separate cold agent is checking facts and re-running tooling — do NOT duplicate that.

Settled in the thread (judge execution against these, don't relitigate): {SETTLED — one line naming the decisions, or "as discussed above"}
Spec: {SPEC_PATH}. Changes on branch {BRANCH}, files under {SCOPE}.

Your job:
1. Did we deliver the spec or quietly under-deliver? Walk each promise; flag anything thinner or dropped.
2. Does each file earn its place? Flag padding/filler; flag genuinely-expected content that's MISSING (not scope-creep).
3. Voice/consistency with {REFERENCE} — match the register, no unexplained contradictions.
4. Internal consistency of the advice/claims; any "good" example that's actually questionable.
5. Overreach — opinion stated as consensus, over-claimed benefit.

Output: findings by severity (CRITICAL/HIGH/MEDIUM/LOW), each with file + specific fix. Skip praise. End with a one-line verdict + the single most important change.
```
