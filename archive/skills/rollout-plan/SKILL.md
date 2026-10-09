---
name: rollout-plan
description: Plan a data, schema, API, or deploy change that must survive old and new code running side by side. Use when a change touches persisted data, a shared schema, or a public API, or deploys where old and new versions run side by side.
---

# Rollout plan

During any deploy, old and new code run together, and old data meets new code. The plan makes every step safe in both directions.

For the rules behind each step (compatibility, data migration, deployment, rollback, watching, cleanup), read [reference.md](reference.md).

1. **Name what is shared.** List every persisted shape, message format, and API the change touches, and every reader and writer of each.
2. **Expand.** Add the new form beside the old: new column, new field, new endpoint. Old code ignores it; nothing breaks.
3. **Migrate.** Move writers to write both forms, backfill old data in bounded batches, then move readers to the new form. Each step deploys alone.
4. **Contract.** Remove the old form only after no reader or writer uses it, checked, not assumed.
5. **Rollback path.** For every step, state how to undo it and what data a rollback would lose. A step with no rollback is a one-way door: mark it and get the user's sign-off.
6. **Watch.** For each step, name the signal that shows it worked (error rate, row counts, a query) and the threshold that stops the rollout.

Done when every step has its deploy order, its rollback, and its signal.
