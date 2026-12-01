---
name: tdd
description: Test-driven development and the rules for any test. Use when building features or fixing bugs test-first, writing or reviewing tests, deciding what to test, or "red-green-refactor".
---

# Test-Driven Development

TDD is the red → green loop. A test is a claim about behaviour that could be false; this skill keeps that claim honest: what a good test is, where tests go, how to pick cases, the anti-patterns, and the rules of the loop. Every section applies on every cycle: consult them before and during the loop, not after.

When exploring the codebase, read `GLOSSARY.md` (if it exists) so test names and interface vocabulary match the project's domain language, and respect ADRs in the area you're touching.

When building the test list, read Choosing Cases in [reference.md](reference.md); when a failure is hard to read or the suite is slow or flaky, read Failure Diagnostics and Suite Health.

## What a good test is

Tests verify behavior through public interfaces, not implementation details. Code can change entirely; tests shouldn't. A good test reads like a specification: "user can checkout with valid cart" tells you exactly what capability exists, and it survives refactors because it doesn't care about internal structure.

See [tests.md](tests.md) for examples and [mocking.md](mocking.md) for mocking guidelines.

## Seams: where tests go

A **seam** is the public boundary you test at: the interface where you observe behavior without reaching inside. Tests live at seams, never against internals.

**Test only at pre-agreed seams.** Before writing any test, write down the seams under test and confirm them with the user. No test is written at an unconfirmed seam. You can't test everything, so agreeing the seams up front is how testing effort lands on the critical paths and complex logic instead of every edge case.

Ask: "What's the public interface, and which seams should we test?" Give each proposed seam a one-line note on what it catches and what it misses.

A regression test for a diagnosed bug is the exception: it goes at the seam where the repro goes red (the `diagnosing-bugs` skill, Phase 5); name that seam in the hand-back instead of confirming it first.

When the shape of that interface is itself in question (how deep the module is, where the seam belongs, what the interface should expose), call the Skill tool with "codebase-design" for the vocabulary. It is the shared source of the module, interface, depth, seam, adapter, leverage and locality terms, and it is a reference to consult, not a session to run.

## Before writing

1. **Acceptance test first.** Drive the change from one test through the real entry point (CLI, HTTP handler, public function), then add unit tests beneath it.
2. **Test list from the spec.** Derive cases from the spec, not from the code: input partitions, each boundary and its neighbours, one case per failure path. Write the list down before the first test.
3. **Property test from the contract.** When the contract states a rule over many inputs (round-trip, ordering, invariant), write it as a property test. When it finds a case, pin the shrunk case as a fixed test.

Done when the seams are confirmed, the test list exists, and each case names the spec line it comes from.

## Anti-patterns

- **Implementation-coupled**: mocks internal collaborators, tests private methods, or verifies through a side channel (querying the database instead of using the interface). The tell: the test breaks when you refactor but behavior hasn't changed.
- **Tautological**: the assertion recomputes the expected value the way the code does (`expect(add(a, b)).toBe(a + b)`, a snapshot derived by hand the same way, a constant asserted equal to itself), so it passes by construction and can never disagree with the code. Expected values must come from an independent source of truth: a known-good literal, a worked example, the spec.
- **Horizontal slicing**: writing all tests first, then all implementation. Bulk tests verify _imagined_ behavior: you test the _shape_ of things rather than user-facing behavior, the tests go insensitive to real changes, and you commit to test structure before understanding the implementation. Work in **vertical slices** instead: one test → one implementation → repeat, each test a **tracer bullet** that responds to what the last cycle taught you.

## Rules of the loop

- **Red before green.** Write the failing test first and watch it fail, then only enough code to pass it. A test not seen red proves nothing: when the code already exists, break it on purpose and watch the test fail. For a fix, delete each load-bearing clause in turn: some test must fail each time, or that clause is untested. Don't anticipate future tests or add speculative features.
- **One slice at a time.** One seam, one test, one minimal implementation per cycle.
- **Red stays red until the code is right.** A failing test is fixed in the code, or the test is shown wrong and the user agrees. Weakening, skipping, or deleting it to get green is a fabricated result.
- **Stronger, not more.** Coverage percentage and test count are never targets: an agent handed a number reaches it with tests that check nothing. Add a test only for a behaviour no existing test would catch breaking.
- **Precise asserts.** Assert the concrete expected value. A truthiness check, a "does not throw", or a snapshot of everything is vacuous when a value exists. Read a snapshot before committing it: one taken from buggy code certifies the bug.
- **Test pain is design feedback.** Heavy setup or a wall of mocks means the design is wrong; fix the design, and leave the mocks unwritten. Logic tangled with UI or I/O moves into a plain object the test can reach (Humble Object); the shell stays thin.
- **Refactoring is not part of the loop.** A refactoring that prepares the change lands before the loop starts, and cleanup lands after it, each on green tests (the `refactoring-pass` skill).

## Reviewing tests

Walk every test against the Review Smells tables in [reference.md](reference.md), the doubles smells in [mocking.md](mocking.md), and the anti-patterns above; each finding names the smell and the line. Check truthfulness by breaking the code and watching the test fail.

Done when every test has been walked against every Review Smells table and every anti-pattern.
