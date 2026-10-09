# Rollout plan: full rule set

The rules behind the six steps in `SKILL.md`: what counts as shared, which changes are safe, how to migrate data, how to deploy, how to back out, what to watch, and how to finish. The core compatibility, dual-write, append-only and migration-testing rules live in the `decision-review` skill's reference; this file adds only what planning needs beyond them.

Distilled from Nygard, *Release It!* (2nd ed.); Humble & Farley, *Continuous Delivery*; Newman, *Building Microservices*; Kleppmann, *Designing Data-Intensive Applications*; Beyer et al., *Site Reliability Engineering*; Forsgren, Humble & Kim, *Accelerate*; Winters et al., *Software Engineering at Google*. Page-cited evidence: assay `research/2026-10-07-programming-books/digests/`.

## Inventory Rules

1. List every shared shape the change touches: tables and columns, documents, message formats, file formats, API fields, config keys, cache keys.
2. For each, list every reader and every writer, including batch jobs, reports, other teams' services and old clients still in the field.
3. Assume every observable behaviour has someone depending on it, promised or not.
4. A shared database is a shared API that nobody versioned. Treat every consumer of it as a caller.

## Compatibility Rules

### Safe Changes
Start from the Compatibility Rules in the `decision-review` skill's reference, then:
1. Adding an optional field or endpoint is safe; removing, renaming, or changing the meaning of one is not.
2. A field never gets a new meaning; add a new field.
3. Readers are tolerant: read only the fields they need, by name, and ignore the rest.

### Breaking Changes
1. First try to avoid the break.
2. When unavoidable, run old and new side by side (expand and contract), and test calls that mix the old and new versions on the same entities.
3. Put a version in messages and URLs; move all routes of a version together.
4. Keep coexisting versions short-lived; two or more long-lived versions double every fix.
5. The provider carries the cost of compatibility, not its consumers.
6. Generated binary stubs (RPC, serialization) can turn any field removal into a lock-step release; check them first.

## Data Migration Rules

### Expand, Migrate, Contract
1. Expand before rollout: add the table, nullable column, view or field. Old code ignores it.
2. During rollout, shims (dual writes in one transaction, triggers, translating readers) keep both forms consistent while old and new code run together.
3. Contract after rollout: drop old structures, then add NOT NULL and foreign-key constraints. Old code cannot satisfy constraints it does not know.
4. Schemaless stores: roll the application out before migrating data, because the dangerous case is old code reading a new document.

### Backfill
1. Trickle, then batch: migrate records as they are touched, then sweep the rest in bounded batches.
2. Every batch is idempotent and restartable from where it stopped.
3. Throttle backfills so production load stays inside its limits.

### Gradual Cut-Over
1. Build the new form as a second view of the same source; move a few users, then more, then all.
2. Every stage stays reversible while the old view exists.

### Testing Migrations
Test on production data (the `decision-review` skill's reference), at production size, and measure how long it runs and what it locks.

## Deployment Rules

### The Same Path Everywhere
1. Build the artifact once; deploy exactly what was tested, checked by hash.
2. Deploy to every environment by the same process; only configuration differs.
3. Inject configuration at deploy or run time, never at build time.
4. Every environment and configuration change goes through version control and the pipeline, never by hand.
5. A deployment fails if anything the application depends on is unreachable; a smoke test after deploy stops a bad release.

### During the Deploy
1. Design for the period during the change, not only before and after.
2. Per instance: prepare, drain, apply, mark ready. Start with the health check reporting "not ready".
3. Canary first, then waves. Small batches deploy more safely than large ones.
4. Separate deploy from release: ship dark behind a flag, then turn it on.
5. Stagger anything that starts on deploy (cache warm-up, cron, config pulls) with random slew to avoid a stampede.
6. A cold cache after deploy can overload the source; ramp traffic up slowly.

### Automation
1. Automation has no judgment. Above about half of capacity removed or a large share of data affected, pause for a human.
2. Start fast, stop slow: removing capacity and deleting data are the unsafe directions.
3. When observed and expected state diverge widely, suspect the observer before acting.

## Rollback Rules

1. Keep the previous version deployed and switch back; next best, redeploy the previous good version through the pipeline.
2. Backing out uses the same process as deploying.
3. For every step, write the undo and what data an undo would lose.
4. A step that cannot be undone (a destructive migration, a sent message, a deleted file) is a one-way door. Mark it, add a checkpoint or backup before it, and get sign-off.

## Watch Rules

1. For each step, name the signal that shows success (error rate, latency percentiles, row counts, queue depth, a reconciliation query) and the threshold that stops the rollout.
2. Watch distributions, not averages.
3. Compare old and new side by side where you can: the same request through both, and the outputs diffed.
4. Spend the error budget deliberately: a rollout with budget left can take more risk than one without.
5. Retries, failover and cache changes made to improve the normal case can widen an outage; check each one for the failure case.

## Cleanup Rules

1. The job is not done until the tools are put away: remove shims, contract the schema, delete old endpoints, remove flags.
2. Schedule the cleanup in the plan, with an owner and a date; temporary fixes become permanent by default.
3. Confirm nothing reads the old form before removing it: check logs, query plans and consumer lists, not memory.

## Review Checklist

Before executing the plan, verify:
- Is every shared shape listed, with every reader and writer?
- Is every change compatible, or split into expand, migrate, contract?
- Are new constraints added only after old code is gone?
- Is every backfill bounded, idempotent and restartable?
- Was the migration tested on production-sized data?
- Does every step have an undo, with one-way doors marked and signed off?
- Does every step have a success signal and a stop threshold?
- Is cleanup scheduled with an owner?

If any answer is no, the plan is not ready.
