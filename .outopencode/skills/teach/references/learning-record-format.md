# Learning record format

Learning records live in `learning-records/`, numbered sequentially: `0001-slug.md`, `0002-slug.md`, etc. Create the directory lazily — only when the first record is written.

They're the teaching equivalent of ADRs: non-obvious lessons, key insights, and stated prior knowledge that steer future sessions. Used to calculate the zone of proximal development.

## Template

```md
# {Short title of what was learned or established}

{1-3 sentences: what was learned (or what prior knowledge was established), and why it matters
for future sessions.}
```

That's the whole format. A record can be a single paragraph — the value is recording _that_ this is now known and _why_ it changes what to teach next, not filling out sections.

## Optional sections

Include only when they add genuine value:

- **Status** frontmatter (`active | superseded by LR-NNNN`) — when an earlier understanding turns out wrong and is replaced.
- **Evidence** — how the user demonstrated understanding. Useful when the claim might be revisited.
- **Implications** — what this unlocks or rules out for future sessions, when non-obvious.

## When to write one

1. **Genuine understanding of something non-trivial** — not just exposure, evidence they can use the concept correctly.
2. **Prior knowledge disclosed** — "I already know X." Record it (and the depth claimed) so future sessions don't re-teach it.
3. **A misconception was corrected** — high-value, predicts future stumbling blocks on related topics.
4. **The mission shifted in response to learning** — cross-link to `MISSION.md` and update it.

Does **not** qualify: material merely covered (coverage isn't learning — wait for evidence), or a session-by-session activity log (records are decision-grade insights, not a journal).

## Supersession

When a later record contradicts an earlier one, mark the old one `Status: superseded by LR-NNNN` rather than deleting it — the history of how understanding evolved is itself useful signal.
