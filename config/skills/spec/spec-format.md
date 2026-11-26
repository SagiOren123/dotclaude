# spec.md format

Short. No implementation detail: that belongs in `plan.md`. `spec-state check` enforces the mechanical rules below; `spec-state --help` names each one.

```markdown
# <Feature name>

## Summary
<2-3 sentences: who has the problem, the problem, and what will be true for them when it is solved.>

## Decisions
- <decision the user settled> — <why>; rejected: <alternative> (<concrete trade-off>)

## Assumptions
- <default the spec relies on that the user has not confirmed> — <why this default>

## Out of scope
- <what this deliberately leaves out>

## Acceptance criteria
Test seam: <the highest level where these criteria are observed>

- **AC-1** When <trigger>, the <system> shall <response>.
  - Must not: <the side effect or regression this forbids>
  - Verify: `<one command that runs this criterion's tests>`

## Open questions
- <question only the user can settle; the section is empty once approved>
```

## Sections

- A Decision may inline a trimmed snippet from a `prototype` run (state machine, schema, type shape) when it states the decision more precisely than prose. Mark it `(from prototype)`.
- Facts the repo already shows (stack, layout, commands) stay out: the reader looks them up there.

## Criteria

- One observable outcome per criterion, in EARS form: `When <trigger>, the <system> shall <response>.` For errors: `If <bad trigger>, then the <system> shall <response>.` For states: `While <state>, the <system> shall <response>.` For an invariant that always holds: `The <system> shall <response>.` For a feature or flag only some builds have: `Where <feature>, the <system> shall <response>.`
- A bounded value gets three criteria: inside, at, and beyond the bound.
- An error path states the response and whether the operation is all-or-nothing.
- **Must not** names what a passing implementation could still break. Leave it out only when nothing plausible would.
- **Test seam** comes before the commands: the seam found in the skill's step 2.1. Every Verify command runs at it, or its criterion says why not.
- **Verify** is the criterion's one proof: `/build` ticks its task on it, and the ship-check verifier runs it again. Write one command, in backticks, with the runner the project already uses, that names this criterion's tests, so it fails while any of them is missing. Near-miss pair: `python3 -m unittest tests.test_pages.PageTest.test_sort_key` fails until that test exists; `pytest -k 'sort or order'` passes as soon as one of the two tests exists.
- A criterion no command can check is not a criterion yet: sharpen it, or move it to Open questions.
