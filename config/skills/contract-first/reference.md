# Contract first: full rule set

What a contract states, who checks each part, how errors are classified, and how a contract may change. `SKILL.md` carries the steps; tests derived from a contract live in `tdd`.

Distilled from Meyer, *Object-Oriented Software Construction* (2nd ed.); Ousterhout, *A Philosophy of Software Design*; Thomas & Hunt, *The Pragmatic Programmer* (20th anniv. ed.); Tarlinder, *Developer Testing*; McConnell, *Code Complete* (2nd ed.); Winters et al., *Software Engineering at Google*. Page-cited evidence: assay `research/2026-10-07-programming-books/digests/`.

## Contract Content Rules

### What a Contract States
1. Behaviour: what the routine does, as a result, not the steps it takes.
2. Precondition: what the caller must guarantee before the call.
3. Postcondition: what the routine guarantees after a call whose precondition held.
4. Invariant: what holds for every instance before and after every public call.
5. Side effects, and each error with the condition that causes it.
6. What it does not cover. Defining a notion includes its edge: what is out.

### The Deal
1. The precondition is the caller's obligation and the routine's benefit; the postcondition is the reverse.
2. A strong precondition and a weak postcondition favour the implementer; the caller wants the opposite. Choose deliberately, not by accident.
3. Specify while or before coding. A routine cannot be shown correct until it is specified.

### Interface Comment
1. Write the interface comment before the body: class comment, then method comments and signatures, then bodies.
2. Say what, tersely. A query names its result; a command is an imperative sentence; a boolean query is a question.
3. Add the precision the code cannot show: units, inclusive or exclusive bounds, null handling, ownership, who frees what.
4. Keep internals out of the interface comment.
5. Anything a caller must know to use the module is part of its interface, written or not. Write it.
6. A long or hard-to-write interface comment is the stop signal: the abstraction is wrong.

## Precondition Rules

1. Reasonable: each clause is justified by the specification alone, never by the implementer's convenience.
2. Checkable: every clause uses only things the caller can see and evaluate.
3. Demanding for software callers. A general-purpose routine has no context to decide what an error means; a tolerant "handle it somehow" branch produces complex, useless code.
4. Non-redundant: each condition is checked on exactly one side. The body never re-tests its own precondition. A condition not in the precondition is checked by the routine.
5. Not for outside input. Data from users, files, networks and sensors is validated at the boundary, in filter modules close to the source. A filter's guarantees must cover the core's preconditions.
6. A violated precondition is a bug in the caller; the routine does not run.

## Postcondition and Invariant Rules

1. A violated postcondition or invariant is a bug in the routine.
2. Every constructor establishes the invariant; every public routine preserves it. Private helpers may break it mid-routine if it is restored before exit.
3. Derive the invariant before claiming to understand a class.
4. The invariant constrains future routines too; it controls how the class can evolve.
5. When several internal states represent one value, state the representation invariant: which internal states are valid at all.
6. With references between objects, an operation on one object can break another's invariant. Check invariants on entry as well as exit, or mirror the clause in the other class.

## Error Rules

### Classify Every Failure
1. A condition that should never occur is a bug: assert it.
2. A condition you expect (bad input, a failed business rule, an unavailable resource) is handled: an error result, an exception, or a defined degraded mode.
3. Report a system failure (resource unavailable) differently from an application failure (bad input).
4. The caller decides how to handle an error; the routine detects and reports it.

### Prefer Fewer Errors
1. First try to define the error out of existence: change the semantics so the condition is normal (delete of a missing key succeeds).
2. Then a priori: a complete precondition the caller meets by testing or by context.
3. Then a posteriori: attempt, then query success, when a failed attempt has no lasting consequence.
4. Exceptions last, for cases neither can cover.
5. Widening the specification turns abnormal cases into normal ones; do it when callers would otherwise all handle the same case.

### Exceptions
1. An exception means the routine could not meet its contract. It is never control flow between routines.
2. Two legitimate responses: retry with changed conditions, or fail after restoring the invariant and reporting to the caller.
3. A handler that returns normally has met the postcondition; otherwise it retries or reports the failure to the caller. Logging alone reports nothing.
4. The handler restores a consistent state; it does not reach the postcondition by another path.
5. Retry only the failure you expect (a busy device, a transient network error), a bounded number of times; let every other exception fail.
6. Keep the original cause when wrapping an exception.
7. Keep handlers simple: bring the object back to a stable state, nothing more.
8. Crash early. A dead program does less damage than a crippled one.

## Checking Rules

1. Keep assertion checking on during development, at least for preconditions. Turn every check on when a bug appears.
2. Never assume production keeps assertions on. Code inside an assertion must have no side effects.
3. Label assertion clauses so a failure names the clause that broke.
4. Before a call whose precondition holds for a reason not visible in context, state the assumption as a check with a comment giving the reason.
5. For a trusted library, check its preconditions (your bugs), not its postconditions.
6. Functions used inside assertions are pure and obviously correct.
7. Without language support, write the contract as comments, types and unit tests.

## Command–Query Separation Rules

1. A command changes state; a query returns information. A function never changes state a caller can observe.
2. Asking a question does not change the answer: no `pop` that removes and returns, no `getint` that reads and advances.
3. Internal caching and lazy computation are allowed when no caller can see the change.
4. A command that can fail returns a typed result or raises, so the caller cannot skip the check. Only where the language has neither, expose the status as a query read after the command, never as an untyped return code.

## Type Rules

1. Replace primitives that carry rules (age, ID, currency, date range) with types that enforce the rule once, at construction.
2. A typed argument removes a precondition and a check from every caller.
3. Push durable business rules into invariants and preconditions; put rules likely to change behind a named query instead.

## Cross-Process Rules

When the interface crosses a process or team boundary (HTTP, events, RPC, a payload another service decodes):
1. The contract is one version-controlled, machine-checkable artifact: OpenAPI for HTTP, AsyncAPI for events, Protocol Buffers for RPC, JSON Schema for a standalone payload. A shared typed interface is enough only when every side builds and deploys together.
2. It states what consumers depend on: operation names, request and response shapes, required and optional fields, nullability, defaults, enum values, error responses, and the compatibility rule.
3. Provider and consumer both check against that artifact, mocks included. A wiki page, mock file or prose copy of the shape is a cache: generate it or link to it.

## Evolution Rules

### Subcontracting
1. An override may weaken the precondition and strengthen the postcondition, never the reverse.
2. The parent's invariant binds every subclass.
3. If a parent feature does not apply to some subclass and the parent's author could have known, fix the parent with a precondition rather than hiding the feature in the subclass.

### Change and Deprecation
1. With enough callers, every observable behaviour is depended on, promised or not. Treat the implementation as the contract once it is live.
2. A wrong interface is deprecated with a pointer to its replacement, implemented by calling the new one, and removed within one major release. The deprecated name keeps working and warns on each use, naming its replacement and removal release. The replacement is at least as stable as what it replaces. A bug fix that breaks callers who relied on the bug ships with a switch back to the old behavior.
3. Deprecation never covers a bug.
4. A library interface converges. If every new use adds a routine, redesign it.
5. Reuse without a contract is folly: an assumption held in another document is an assumption nobody checks.

## Review Checklist

Before writing the body, verify:
- Does the contract state behaviour, pre, post, invariant, side effects and errors, and what is out?
- Is every precondition clause justified by the specification and checkable by the caller?
- Is each condition checked on exactly one side?
- Is outside input validated at the boundary, not by preconditions?
- Is every failure classified: bug (assert) or expected (handled)?
- Could any error be defined out of existence?
- Does every query leave observable state unchanged?
- Is the interface comment short and free of internals? If it is long, is the design reworked?
- Does any change to an existing contract only weaken the precondition or strengthen the postcondition?

If any answer is no, fix the contract before the code.
