# Decision review: full rule set

The full checks behind the **integration** (including operability), **correctness**, **design**, **tests** and **security** lenses in `SKILL.md` §4. Each check is a place to look; a candidate still has to survive §5 Verify. Error classification and command–query separation live in the `contract-first` skill's reference; depth and pass-through vocabulary in the `codebase-design` skill.

Distilled from Nygard, *Release It!* (2nd ed.); Kleppmann, *Designing Data-Intensive Applications*; Beyer et al., *Site Reliability Engineering*; Ousterhout, *A Philosophy of Software Design*; Fowler, *Patterns of Enterprise Application Architecture*; Thomas & Hunt, *The Pragmatic Programmer* (20th anniv. ed.). Page-cited evidence: assay `research/2026-10-07-programming-books/digests/`.

## Integration Point Rules

### Failure-Mode Questions
For every new external call, I/O and resource use, ask what happens when it:
- cannot connect
- takes ten minutes to connect
- connects, then drops
- accepts the connection and never answers
- answers in two minutes
- receives 10,000 simultaneous requests
- fills the disk while logging the error
- returns HTML where JSON was promised, or megabytes where kilobytes were expected

### Timeouts
1. Every outbound call has connect and read timeouts; every pool checkout has a wait limit.
2. Timeout handling lives in one reusable gateway or primitive, so it is right in one place.
3. Timeout values come from the observed latency distribution, not a guess.
4. After a timeout, the remote side may or may not have acted. Code that treats a timeout as "nothing happened" is a defect.
5. A success needs a positive answer from the application, not a transport-level ack.

### Retries
1. Bound the number of attempts.
2. Back off exponentially, with jitter; a fixed interval concentrates load on the same moment.
3. Retry only transient errors. Never retry constraint violations, malformed requests or permanent errors.
4. Treat overload errors differently from failures: back off further, or stop.
5. Retry at one layer only, the one directly above the failing component; retries at every layer multiply.
6. Prefer queueing the work for later over retrying inside the caller's timeout.

### Idempotency
1. A retried write whose first attempt committed with a lost ack runs twice. Every retried mutation needs an idempotency key.
2. Generate the operation ID at the client and carry it end to end; enforce it with a unique constraint or a dedup check.
3. Side effects outside the transaction (email, HTTP calls, messages) still happen when the transaction aborts. Move them after commit, or make them idempotent too.

### Circuit Breakers and Fallbacks
1. Wrap calls to dependencies that can fail slowly.
2. When open: fail fast, serve a cached value, return a generic answer, or call a secondary service.
3. The fallback is a business decision; confirm it with the user, not only in code.
4. Breaker state changes are logged, and operators can trip or reset the breaker.

### Fail Fast
1. Check resources, breakers and input before reserving anything or starting the work.
2. Report a system failure (resource unavailable) differently from an application failure (bad input), so bad input never trips an upstream breaker.

### Bounds and Load
1. Every query that can return more than one row has a limit; paginate in the service call.
2. A relation that can accumulate unlimited children is a time bomb.
3. Queues are finite. An unbounded queue turns overload into unbounded latency.
4. A slow response is worse than an error. Reject at the edge, early and cheaply.
5. Bulkheads: separate pools or capacity per dependency, so one slow integration cannot take every thread.

### Responses and Payloads
1. Treat a response as data until it is validated; do not map it straight into domain objects.
2. Translate partner payloads at the boundary. A gateway wraps each awkward external API in typed methods; no partner DTO travels past it.
3. Vendor client libraries are code you cannot see. Assume they hang and leak until shown otherwise.

### Remote Boundaries
1. Remote interfaces are coarse-grained. One call that does the job beats ten chatty ones.
2. A remote call never looks like a local one.
3. A transaction never spans multiple requests, and closes before the reply goes back to a remote client.

### Dual Writes
1. Writing the database and then a cache, index or second store from application code races and leaves them silently inconsistent.
2. One system of record. Derive every other store from it, in order (change data capture or an event log).

## Concurrency and Data Rules

### Lost Updates
A read-modify-write cycle (counter, list edit, whole-document save) loses concurrent updates. Fix in this order:
1. the database's atomic operation
2. the database's lost-update detection, where it has it
3. an explicit lock on the rows read (`SELECT … FOR UPDATE`)
4. compare-and-set, if it is safe on this database

ORMs make the unsafe cycle the easy path; check every ORM load-modify-save.

### Write Skew
1. Check-then-act on a premise another transaction can change (booking, uniqueness, balance, on-call rota) is not prevented by snapshot isolation.
2. Fix with serializable isolation, a lock on the rows read, or a unique constraint.
3. When the check is for the absence of rows, a row lock locks nothing; use a constraint or serializable isolation.

### Isolation Levels
1. The label is not the guarantee. Repeatable read, snapshot and serializable mean different things in different databases.
2. Check what the database actually provides before relying on it.

### Multi-Object Writes
1. A counter, a foreign key and an index that must change together need one transaction.
2. A multi-put or batch API is not a transaction unless its documentation says so.

### Invariants
1. The database enforces only the constraints it is told about. Push what you can into unique, foreign-key and check constraints.
2. Everything else is the application's job, in one owner.

### Time and Clocks
1. Durations and timeouts use the monotonic clock, never wall-clock time.
2. Never order events across machines by wall-clock timestamp; last-write-wins on timestamps silently drops data.
3. Optimistic-lock versions are counters, not timestamps.
4. Bucket by event time, not processing time; a replayed backlog otherwise looks like a traffic spike.

### Pauses and Fencing
1. A process can pause anywhere: GC, VM suspension, swapping.
2. A lease checked and then used is unsafe. The resource rejects writes from a stale holder with a fencing token.

### Stored Data
1. Code that destructively overwrites data turns a bad deploy into lost data. Prefer append-only records and compensating entries where recovery matters.
2. Every accumulator needs a drain: logs, caches, tables and temp files that grow need a purge or a cap. Caches need a memory limit and an invalidation strategy.
3. A cache key covers every input that shapes the output (target, config, origin, credentials); a false hit is worse than a miss. A file-keyed cache includes mtime and size, or a content hash.
4. Write a completion marker only after the last mutation. Any change to cached or serialized output bumps its format version.
5. For each state a script or process persists, resume handles a crash right after that write, held locks and stale completion markers included. Acknowledgements come after the durable commit.

### Concurrency Primitives
1. Use proven primitives in known patterns. No home-made pool, queue, lock scheme or service discovery.
2. Concurrency does not compose. Prefer simple, conservative schemes and immutable data.

## Compatibility Rules

1. Safe changes: require a subset, accept a superset, return a superset, except a closed set a client switches on: a new enum value, status or error kind is breaking unless the field said from the start that it may grow.
2. Loosening validation breaks other readers of the data; changing what a default means is breaking. Data written by the new version must not break the old one after a rollback.
3. Once live, the implementation is the specification. Tightening validation on a field that used to accept anything is a breaking change.
4. A change that needs provider and caller deployed together is a coupling defect.
5. Schema changes go expand, roll out, contract. New constraints arrive only after the old version is gone.

## Design Red Flags

Name the flag, then the move that removes it. Judge each design as if the next contributor is an agent that sees only the files it opened, copies the nearest example, and takes the shortest path that compiles: prefer the design where a change that looks right from one file is right for the whole repo.

| Flag | Look for | Move |
|---|---|---|
| Shallow module | Interface about as complicated as the functionality behind it | Merge with its caller or callee, or deepen it until the interface hides real work |
| Information leakage | The same knowledge in several places, e.g. two classes that both know a file format | Give that knowledge one owner |
| Temporal decomposition | Structure follows execution order, so shared knowledge lands in several steps | Organize by the knowledge each part needs, not by when it runs |
| Overexposure | A common feature's API forces callers to learn rarely used ones | Defaults that do the right thing; move the rare options out of the main path |
| Pass-through method | A method that only passes its arguments to another, usually with the same API | Remove the layer, or give it a different abstraction |
| Repetition | The same or almost the same code over and over | Find the abstraction it is missing |
| Special-general mixture | A general mechanism holds code for one particular use | Move the special case up to its caller |
| Conjoined methods | One method cannot be understood without reading another | Merge them, or split so each stands alone |
| Comment repeats code | The comment says what the code beside it says | Rewrite the comment to say what the code cannot |
| Implementation docs in the interface | Interface comments describe internals | Interface docs say what and when; internals stay inside |
| Vague name | A name broad enough to mean many things | A precise name; if none exists, see Hard to pick name |
| Hard to pick name | No simple name gives a clear picture | Redesign; the abstraction is unclear |
| Hard to describe | A simple, complete interface comment is hard to write | Redesign before writing more code |
| Nonobvious code | Meaning or behaviour cannot be grasped on a quick read | Rename, restructure, or document the hidden fact |
| Split ownership | More than one module writes the same state, or keeps its own copy | One owner per piece of state; others read it or ask the owner |
| Two ways to do one task | The design supports more than one way to do the same task, so each keeps gaining callers | Keep one; move callers off the others and delete them in the same change |
| Importable internals | A caller can import a module's internals, so they become interface | Make them unreachable from outside, so the import fails the build |
| Hand-synced list | Two or more places list the same items, and adding one means editing each | Keep one list and derive the rest; if one cannot be derived, fail the build when they disagree |

### Layering and Coupling Rules
1. Leak test: imagine a second front end (a CLI beside the web app). Logic it would have to duplicate has leaked into the presentation layer. Domain logic stays out of controllers, views and serialization code.
2. One concept repeated in every layer (Foo, FooController, FooMapper, FooDTO in one commit) is evidence of bad layering.
3. An upstream concept that every consumer would have to learn gets flattened before it is published.
4. Law of Demeter: one dot per access, except a stable standard library. Tell, don't ask.
5. A required call order that nothing enforces is hidden temporal coupling; enforce it in the type or the API, or remove it.
6. Global mutable data is guilty until proven innocent.
7. Pull complexity down: a simple interface matters more than a simple implementation. A new config parameter is a flag unless callers can choose a better value than the module can.

## Operability Rules

1. Logs serve the operator. ERROR means someone must act; user-input errors are logged as warnings at most (the operation still fails); every message carries a trace ID.
2. Configuration is an operator interface. Name properties by function, keep per-environment values in one place each, and keep them out of the source tree.
3. New integrations ship with a switch to disable them, and controls for pool sizes and timeouts.
4. No self-destruct button: a production control that flushes or deletes everything needs a guard.
5. Health checks report whether the instance can serve, not only whether it is running.

## Test Rules for Review

1. A test of an integration point must be devious: refused connections, a stall after the handshake, one byte every thirty seconds, the wrong content type, a huge payload.
2. Test at production shape: production-sized data, the most expensive operation at several times its normal share, randomized timing.
3. Migrations are tested on a copy of real production data.
4. A passing test is weak evidence against a race. Reason about the anomaly class instead.
5. Tests of a provider written by its consumer catch gaps the provider's own tests miss.
6. Backups are tested by restoring; stored data by reading it back.

## Security Rules

1. Never trust input. Scrub on the way in, escape on the way out.
2. Never build structured data by concatenating strings, SQL included.
3. Authorize every request. Possessing a URL or an ID is not permission; to an unauthorized caller the resource does not exist.
4. Build filesystem paths from server-side identifiers, not client-supplied names. Fetch only URLs from an allow-list, never an arbitrary user-supplied one.
5. Keep only the sensitive data you need, and purge it when it is no longer needed.
6. Checks fail closed: a missing prerequisite or a failed setup fails the operation, never falls back to a laxer default.
7. Attack the guard with degenerate input: an empty value that short-circuits it is a bypass (`[].every(f)` is true). Enforce limits on the bytes received, not a declared size, and check them before allocating or decompressing.
8. A new or changed regex runs in linear time: no nested or adjacent unbounded quantifiers that can match the same characters, no unbounded leading quantifier in an unanchored search. A user-supplied pattern or glob gets a length cap before it is compiled.

## Common False Positives

Candidates reviewers often raise that usually fall in §5. Drop one unless this codebase gives evidence against the reason:

- **"Add error handling"** where the caller, the framework, or a top-level handler already owns the error path.
- **"Validate the input"** in an internal function whose callers already validate. Trace one caller first.
- **"Magic number"** for a well-known constant (an HTTP status, `1000` ms, `1024`, index `0` or `-1`) or a single-use local whose name says what it is.
- **"Function too long"** for an exhaustive match, a config or test table, or generated code. Length is not complexity.
- **"Possible null"** where a guard or a type narrowing in scope already rules it out.
- **"N+1 query"** on a loop over a small fixed set, or on a path that already batches.
- **"Missing await"** on a call that is deliberately detached (logging, metrics, a queue push) and marked as such.
- **"Hardcoded value"** in a test fixture or an example. Tests should hardcode their expectations.
- **Security theatre**: non-cryptographic randomness (jitter, sampling), or `eval` on a surface that exists to load code.

The test for any candidate like these: would a senior engineer on this team change it in review?

## Review Checklist

Before finishing the Discover pass, verify:
- Does every new external call have a timeout, a bounded retry policy and a defined failure outcome?
- Are retried mutations idempotent?
- Is every result set and queue bounded?
- Is every shared write atomic, locked, constrained or versioned?
- Are durations on the monotonic clock, and is no cross-machine ordering done by wall clock?
- Is the change compatible with callers and data that already exist?
- Does each design flag found have a named move?
- Can each new test fail when the code is wrong?
- Is all untrusted input validated before it reaches a sink?

If any answer is no, it is a candidate.
