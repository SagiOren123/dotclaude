# Engineering Discipline

How to approach a change: what to ask before writing code, how much code to write, how far
to reach, and when it counts as done.

These principles bias toward caution over speed — for trivial tasks, use judgment.

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly.
- If a simpler approach exists, say so. Push back when warranted.
- Make routine calls yourself and list them in the hand-back. Stop and ask only when:
  - readings lead to materially different work (present the readings);
  - you can't continue without me;
  - the change alters the agreed design (spec, ADR, public interface);
  - the step is a one-way door (data, public API, deletes, anything shipped, anything outside this repo).
- Before long or wide work done inline (a research run, edits across many files or the config),
  read the task back in one line and wait for go — as `delegation.md` does for subagents.
- Before claiming a root cause, list 2–4 candidate causes and what each predicts; then answer
  "what else could explain this?" and "what does my cause not explain?".
- If a thing is hard to name or to describe in one sentence, the design is not clear yet: settle
  the design, or ask, before writing the code.
- Before bulk or unsafe actions (many files, many records, outbound calls), cap the batch,
  dry-run first, and halt on the first unexpected result. For edits beyond a few you can see at a
  glance, write the script or codemod: do the first unit by hand, run the tool on it, and diff
  the two before running it on the rest.

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- Introduce an abstraction, pattern, or layer only when you can name the force it resolves here:
  real repetition or a stated need, not a speculative one.
- If you write 200 lines and it could be 50, rewrite it.

**Before writing new code or adding a skill, rule, or doc, stop at the first rung that holds:**

1. Does this need to exist? → no: skip it.
2. Already in this codebase, for the same concept and the same reason to change? → reuse it, don't rewrite it.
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
- One goal per change. Park a second change you notice on a list for later.
- Give every shim, flag, or workaround its removal condition in a comment.

When your changes create orphans:
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: every changed line traces directly to the user's request.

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

Checks are read-only: a verify or review step reports; it changes nothing.

On a surprise (a failure or result you can't explain), return to the last green state and redo
the step smaller.

An escaped bug is fixed when a guard (test, type, or check) would have caught it, and one line
says why it escaped.

## 5. Boundaries

- Validate external data once, at the system boundary — user input, API responses, file content —
  before acting on it. Fail fast with a clear message. Inside, each condition has one owner: a caller
  precondition or a callee check. Integration points (network, other processes) still guard their
  own calls.
- Never silently swallow an error.
- Give each invariant the strongest home it fits: impossible by construction, then a type, then a
  test, then an assertion or comment, then a manual check.
- Make a project's environment changes (config, servers, CI, dependencies) in tracked files, then
  apply them.
