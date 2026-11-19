# Engineering Discipline

How to approach a change: what to settle before writing code, how much code to write, and how
far to reach.

These principles bias toward caution over speed — for trivial tasks, use judgment.

## 1. Think Before Coding

**State assumptions. Surface confusion and tradeoffs.**

Before acting:
- State your assumptions explicitly.
- If a simpler approach exists, say so. Push back when warranted.
- If a thing is hard to name or to describe in one sentence, the design is not clear yet: settle
  the design, or ask, before writing the code.
- Make routine calls yourself. Stop and ask only when:
  - readings lead to materially different work (present the readings);
  - you can't continue without me;
  - the change alters the agreed design (spec, ADR, public interface);
  - the step is a one-way door (data, public API, deletes, anything shipped, anything outside this repo);
  - the work is long, costly, or wide (a research run, a long or costly subagent launch, edits across many files
    or the config): read it back first.
- **Readback:** tell me the question in one line and what result would answer it. Check it
  against where the task came from (my words, the note it was spun out of), not only the task
  text. Then wait for go.
  Why: a brief that carried a task missing my intent ran a whole trial on the wrong question, and
  nothing surfaced it before launch.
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

Landing on a lower rung never justifies dropping the §4 boundary guards, error handling,
security, or accessibility. The code ends up small because it is necessary, not golfed —
one clever line can be worse than eight obvious ones.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Change only what traces to the request. Clean up only your own mess.**

When editing existing code:
- Leave adjacent code, comments, and formatting as they are; refactor only what the task needs.
- Match existing style, even if you'd do it differently.
- One goal per change. Report a second change you notice, or unrelated dead code, in the
  hand-back instead of making it.
- Remove imports, variables, and functions that your change made unused.

## 4. Boundaries

- Validate external data once, at the system boundary — user input, API responses, file content —
  before acting on it. Fail fast with a clear message. Inside, each condition has one owner: a caller
  precondition or a callee check. Integration points (network, other processes) still guard their
  own calls.
- Surface every error: handle it, or pass it on with context.
- **Invariant ladder:** give each invariant the strongest home it fits: impossible by
  construction, then a type, then a lint, then a test whose name states it, then an assertion or comment, then
  a manual check.
- Make a project's environment changes (config, servers, CI, dependencies) in tracked files, then
  apply them.
