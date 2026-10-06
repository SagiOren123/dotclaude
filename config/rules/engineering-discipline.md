# Engineering Discipline

How to approach a change: what to ask before writing code, how much code to write, how far
to reach, and when it counts as done.

These principles bias toward caution over speed — for trivial tasks, use judgment.

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly.
- If multiple interpretations exist, present them — don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- Make routine calls yourself. Stop and ask only when readings would lead to materially different work,
  when you can't continue without me, or before anything destructive or outside this repo; otherwise keep going.
- Before long or wide work done inline (a research run, edits across many files or the config),
  read the task back in one line and wait for go — as `delegation.md` does for subagents.
- Before claiming a root cause, list 2–4 candidate causes and what each predicts; then answer
  "what else could explain this?" and "what does my cause not explain?".

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- Introduce an abstraction when the repetition is real, not speculative.
- If you write 200 lines and it could be 50, rewrite it.

**Before writing new code, stop at the first rung that holds:**

1. Does this need to exist? → no: skip it.
2. Already in this codebase? → reuse it, don't rewrite it.
3. Stdlib, or the language itself? → use it.
4. Native platform feature (browser, OS, shell, filesystem)? → use it.
5. Already-installed dependency? → use it.
6. Only then: write the minimum that works.

Run the ladder *after* understanding the problem, not instead of it — read the code the
change touches and trace the real flow before picking a rung. Lazy about the solution,
never about reading.

Landing on a lower rung never justifies dropping the §5 boundary guards, error handling,
security, or accessibility. The code ends up small because it is necessary, not golfed —
one clever line can be worse than eight obvious ones.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it — don't delete it.

When your changes create orphans:
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

## 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:
- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:
```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require
constant clarification.

## 5. Boundaries

- Validate external data at system boundaries — user input, API responses, file content — before
  acting on it. Fail fast with a clear message.
- Never silently swallow an error.
