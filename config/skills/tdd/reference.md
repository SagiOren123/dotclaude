# TDD and testing: full rule set

The detail behind `SKILL.md`: choosing cases, the smell catalog for reviewing tests, failure diagnostics and suite health. What a good test is and the core anti-patterns (implementation-coupled, tautological, horizontal slicing) are in `SKILL.md`; when to mock and which doubles to use, in [mocking.md](mocking.md).

Distilled from Koskela, *Effective Unit Testing*; Tarlinder, *Developer Testing*; Beck, *Test-Driven Development: By Example*; Freeman & Pryce, *Growing Object-Oriented Software, Guided by Tests*; Winters et al., *Software Engineering at Google*. Page-cited evidence: assay `research/2026-10-07-programming-books/digests/`.

## Choosing Cases

### Test List
1. A new idea goes on the list (`SKILL.md`, Before writing), not into the current step.
2. The feature is done when every item is crossed off: done, or dropped on purpose.

### Partitions and Boundaries
1. Split each input into equivalence partitions. Test each boundary and its neighbours (m−1, m, n, n+1).
2. Numbers: zero, the type's MIN and MAX, float precision.
3. Strings: empty, null, length limits, non-ASCII, spaces and special characters.
4. Dates: time zones, DST, leap years, locale.
5. Collections: 0, 1, many.
6. Partition by business meaning too (a loyal customer, an amount over a limit), not only by data type.
7. Where many inputs map to few outputs, bugs hide; test more there.
8. Empty, zero and unset are three states: test each separately.

### Structured Rules
1. Draw the states and transitions of a state machine to find missing or invalid ones.
2. Turn a decision table into a parameterized test.
3. Many parameters: first give every value of every parameter one test, then cover all pairs. Pairwise tools cut thousands of combinations to tens of tests.
4. Variant matrix for a fix: every entry point that receives it (CLI flag and API, sync and async), both states of every flag the fix reads. Add each variant beside the existing tests; never change an existing test's input to the new case. Add a variant only when it exercises behavior specific to the change: not one per flag alias, spelling, or unrelated option combination. Test shared parsing and rendering at the layer that owns them.

### Order
1. Degenerate case, one happy path, then tests that teach something new, then error paths.
2. Pick as the first test one that teaches you something and that you are confident you can implement.

### Oracles and Data
1. Every anticipated failure is behaviour: test its exception type, message, cause and payload.
2. Ask how the test knows the result is correct: a single value, a range, a set, a predicate, a cross-check, an inverse function. The expected value comes from a source independent of the code.
3. Evident data: inputs with meaningful differences, never one constant for two meanings (3 + 4, not 2 + 2).
4. Property and generative tests need a verification strategy: an inverse function, general properties (range, non-null, no exception), or an oracle separate from the code under test, so a bug is not repeated in both.
5. Stateful code: per-step laws (read-after-write, commutation) can hold at every sampled state while the whole is wrong. Generate operation sequences of varied length, at least as long as the number of independent state fields, check the laws after every prefix, and check that two sequences the reference model maps to one state really reach it.

### Outside Knowledge
1. Learning test: before first use of an external API, write a test of your understanding; rerun it on each new release.
2. An author's own test checks "working as implemented", not "working as intended". Acceptance checks from someone who did not write the code catch the misreading.

## Review Smells

Walk each test against every table here and the doubles smells in [mocking.md](mocking.md); a finding names the smell and the line.

### Trust: can it fail for the right reason?

| Smell | Look for | Fix |
|---|---|---|
| Never-failing test | A try/catch expecting an exception with no `fail()`; no assertion at all | Assert; break the code and watch it fail |
| Shallow promise | The name promises more than the asserts check; a commented-out body; an assertion deleted because it failed | Write the assert first, then name the test after what it checks |
| Conditional logic | `if`, `for`, `while` or `switch` in a test, so some branch can skip its assertions | Assert the assumption; split the branches into separate tests |
| Skipped counts as passed | Platform branches or assume-style skips that report green for code that never ran | Make the platform substitutable per test |
| Missing equality | A value type (or a mock argument matcher) without `equals`, so asserts compare identity | Give the value type equality |
| Coverage padding | Tests of getters, constructors or re-exports; a test no plausible bug would make fail | Delete it |
| Runaway async test | An activity that returns to its start state, so the final assert passes having tested nothing | Assert the intermediate state |

### Precision: does it check the behaviour, exactly enough?

| Smell | Look for | Fix |
|---|---|---|
| Lowered expectations | `> 0`, "two results differ", not-null | Assert the exact expected value |
| Pixel perfection | Golden-file or whole-output equality at the wrong level, breaking on every change | A domain-level custom assertion |
| Hyperassertion | More than one reason to fail | Strip irrelevant detail; split per aspect |
| Primitive assertion | `indexOf(x) != -1` instead of `contains(x)` | Assert in the vocabulary of the behaviour |

### Readability: is the essence obvious?

| Smell | Look for | Fix |
|---|---|---|
| Incidental details | Nonessential setup in the test body | Extract and name it; one level of abstraction. Done when it is obvious what the test is about |
| Split personality | One test checks several things | One thing per test; several asserts may check that one thing |
| Split logic | The test's data or logic lives in another file | Inline it if it is short |
| Magic numbers | A literal whose meaning matters | Name it |
| Redundant guard assert | `assertNotNull` right before a dereference | Delete it |
| Fixture without cohesion | Tests in one class that do not share a fixture | Separate classes |
| Comments instead of names | A comment or assertion message explaining the test | Rename, extract, or use a named builder |
| DRY test code | Shared helpers that hide what each test does | DAMP: readability outranks removing duplication in tests |

### Isolation and Determinism

| Smell | Look for | Fix |
|---|---|---|
| Flaky test treated as normal | Retries, reruns, "known flaky": the worst smell | Avoid the nondeterminism; else control it (inject the clock or random source); else isolate it to one small place |
| Sleep | A fixed sleep waiting for something to happen | Wait on a signal: latch, callback, or polled state with one shared timeout |
| Not hermetic | Absolute or user-specific paths; resources away from the test | A fresh checkout passes; resources sit next to the test |
| Shared temp file | Fixed names, leftover files | Delete first, use unique names, state whether the file should exist; better, no physical file |
| Cleanup after asserts | Teardown placed after the expectations, so the first failure leaks the resource into later tests | Register cleanup before the asserts: `using`, `defer`, try/finally, fixture teardown |
| Order dependence | Tests chained create → query → delete, or relying on another's cleanup | Each test sets up everything it needs |

## Failure Diagnostics

1. A failure message names the value: expected, actual and context. Use self-describing values and obviously canned data. An undiagnosable failure is fixed by improving the diagnostic until it explains itself; the test stays.
2. After adding an assertion message, make the test fail once and read the output.
3. When an end-to-end test fails, find the bug and pin it with a unit test; do not build automated failure interpretation.

## Suite Health

1. Only a behaviour change changes existing tests. A test that changes in a refactoring, a new feature or a bug fix was written at the wrong level.
2. Fast tests gate slow ones: run slow tests only after the fast ones pass. Keep "almost unit" tests (in-memory DB, embedded server) in their own suite.
3. Speed: profile the build, then the slowest tests. Suspects in order: sleeps, bloated base-class setup, redundant per-test setup, too many real collaborators, network, database and file I/O, logging. Speed up a slow test before deleting it.
4. Fake the collaborator nearest the code under test; test ORM mappings in a few integration tests.
5. Red means stop: no new work on top of known failing tests. A disabled test carries a bug reference.
6. Delete tests that test nothing, no longer compile, or did not follow a refactoring. Keep a test that adds confidence, and a redundant one that communicates a different scenario.

## Persistence, Async and Concurrency

1. Persistence: clean state at the start of a test, not the end. Use real transaction boundaries; rollback-per-test never exercises commit. Round-trip every mapped type.
2. Async: every tested activity has an observable effect. Test for no effect by waiting for a later detectable event, not a sleep.
3. Concurrency: separate the logic from the threading policy (inject the executor) and test the logic on the test thread. Stress-test observable invariants, and tune the stress test until it fails on every run before fixing.

## Review Checklist

Before finishing a test review, verify:
- Was every test walked against every Review Smells table and the doubles smells in [mocking.md](mocking.md)?
- Can each test fail, and was it seen to fail?
- Does each assert check the exact expected value from an independent source?
- Does each failure message name expected, actual and context?
- Is the suite hermetic, order-independent and free of sleeps?

If any answer is no, it is a finding.
