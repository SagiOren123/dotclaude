---
name: testing
description: "Language-neutral rules for writing and reviewing tests. Use when writing tests, deciding what to test, or reviewing agent-written tests. Language tooling: py-rules, ts-rules, shell-rules, rust-rules; red-green loop and test anti-patterns: tdd."
---

# Testing

A test is a claim about behaviour that could be false. Every rule here keeps that claim honest. What a good test is, where seams go, and the test anti-patterns live in the `tdd` skill; this skill adds what `tdd` does not cover.

When building the test list, read Choosing Cases in [reference.md](reference.md); when reviewing tests, walk its Review Smells; when a failure is hard to read or the suite is slow or flaky, read Failure Diagnostics and Suite Health.

## Before writing

1. **Acceptance test first.** Drive the change from one test through the real entry point (CLI, HTTP handler, public function), then add unit tests beneath it.
2. **Test list from the spec.** Derive cases from the spec, not from the code: input partitions, each boundary and its neighbours, one case per failure path. Write the list down before the first test.
3. **Property test from the contract.** When the contract states a rule over many inputs (round-trip, ordering, invariant), write it as a property test. When it finds a case, pin the shrunk case as a fixed test.

Done when the test list exists and each case names the spec line it comes from.

## Writing

- **Seen red.** A test proves nothing until it has been seen to fail: run it before the code exists, or break the code on purpose and watch it fail.
- **Stronger, not more.** Coverage percentage and test count are never targets: an agent handed a number reaches it with tests that check nothing. Add a test only for a behaviour no existing test would catch breaking.
- **Precise asserts.** Assert the concrete expected value. A truthiness check, a "does not throw", or a snapshot of everything is vacuous when a value exists.
- **Humble Object.** Logic tangled with UI or I/O moves into a plain object the test can reach; the shell stays thin.
- **Test pain is design feedback.** Heavy setup or a wall of mocks means the design is wrong; fix the design, and leave the mocks unwritten.
- **Red stays red until the code is right.** A failing test is fixed in the code, or the test is shown wrong and the user agrees. Weakening, skipping, or deleting it to get green is a fabricated result.

## Reviewing agent-written tests

Walk every test against the Review Smells tables in [reference.md](reference.md) and the `tdd` skill's anti-patterns; each finding names the smell and the line. Check truthfulness by breaking the code and watching the test fail.

Done when every test has been walked against every Review Smells table and the `tdd` anti-patterns.
