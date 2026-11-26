# plan.md format

The task list is the progress record that `/build` ticks. `spec-state check` enforces the mechanical rules below; `spec-state --help` names each one.

```markdown
# Plan: <feature name>

Spec: [spec.md](spec.md)
Suite: `<the project's full test command>`

## Design
<At most 10 lines: modules, data flow, new dependencies. Record only what departs from the project's conventions, and each deliberate "not using X".>

## Tasks

### Phase 1: <name>
- [ ] T1: <what> (AC-1, AC-2)
  - Skill: tdd
- [ ] T2: <what, turning no criterion green>
  - Skill: direct edit
  - Verify: `<command>`
- [ ] CHECKPOINT

## Risks
- <risk> — <mitigation>
```

## Tasks

- A task lists the criteria whose Verify commands it turns green, and `/build` runs exactly those commands to tick it. Each criterion is listed by one open task. A task that turns no criterion green (scaffolding, wiring, one batch of a migration) carries its own Verify command.
- Each task names its skill, by what it changes:

| The task | Skill |
|---|---|
| Adds or changes behavior | `tdd` |
| Adds a public interface or a module others call | `contract-first, tdd` |
| Changes behavior in code with no tests around it | `legacy-code-changes, tdd` |
| Changes no behavior: config wiring, docs, a mechanical rename or batch of an expand–contract | `direct edit` |

Near-miss pair: renaming a field across its call sites is a direct edit (behavior unchanged); raising a default timeout in config is `tdd` (behavior changed, so a test goes red first).

## Rules

- A task leaves no design choice to `/build`: a signature, data shape, error strategy or dependency it needs is in Design or in the task.
- Each task is a vertical slice: a narrow path through every layer it touches (schema, API, UI, tests) that its commands check on their own. Size it to fit one fresh context.
- A wide refactor (one mechanical change across many call sites) cannot land as a green slice: expand (add the new form beside the old), migrate the call sites in batches, one task per batch and each green, then contract (delete the old form) once no caller remains.
- Order: interfaces before implementations, fixtures before the tests that use them, a change that makes the next one easy before that change.
- At most 4 phases. Each ends with a `- [ ] CHECKPOINT` box, where `/build` runs the Suite and waits for the user's go.
- Add **Risks** (at most 5) only for large or risky work: many criteria, a migration, new infrastructure.
