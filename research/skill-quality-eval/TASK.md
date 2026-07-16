# Skill Quality Eval — Shared Task

Implement the same feature in your assigned language. Do **not** look at other agents' output.

## Feature: Event-sourced task workflow reducer

Build a small library that replays a stream of untrusted JSON events into a typed task state.

### Wire format (untrusted input)

Events arrive as JSON objects in an array. Each event has:

```json
{ "type": "<EventName>", "task_id": "<string>", "at": "<ISO-8601 timestamp>", ... }
```

Event variants and extra fields:

| type | extra fields | meaning |
|------|--------------|---------|
| `TaskCreated` | `title: string` | task enters `open` |
| `TaskStarted` | — | `open` → `in_progress` |
| `TaskBlocked` | `reason: string` | `in_progress` → `blocked` |
| `TaskUnblocked` | — | `blocked` → `in_progress` |
| `TaskCompleted` | — | `in_progress` → `done` |
| `TaskCancelled` | `reason: string` | any non-terminal state → `cancelled` |

Rules:

- First event for a task must be `TaskCreated`.
- Terminal states (`done`, `cancelled`) accept no further events.
- Invalid transitions return a structured error (not throw uncaught).
- Unknown event shapes or missing required fields are validation errors at the boundary.

### Required API

Export:

1. **`parseEvents(raw: unknown)`** — validate untrusted input; return parsed events or validation error.
2. **`reduceTask(events)`** — fold events into final `TaskState` or transition/validation error.
3. **Types** — state must be a discriminated union so illegal combinations are unrepresentable (e.g. `blocked` with no `reason`, or `done` with `in_progress` fields).

### Project requirements

Create everything under your assigned output directory (given in your prompt):

- Full project scaffold (deps manifest, strict type-check config, test runner).
- Source in `src/` layout.
- Tests covering:
  - happy path: create → start → complete
  - blocked/unblocked path
  - cancel from `open`
  - reject invalid transition (e.g. complete from `open`)
  - reject malformed JSON at boundary
  - **at least one type-level test** pinning a public type (Python: `assert_type`; TypeScript: `expectTypeOf` or equivalent)
- Run type checker and tests; fix until green.
- Include a short `README.md` with run commands.

### Do not

- Use web frameworks.
- Skip strict typing.
- Use `any` / untyped escape hatches without justification.

## Deliverable

When done, report:

1. Output directory path
2. Commands run and their exit codes
3. Brief design notes (modeling choices, error types)
4. Any tradeoffs or known gaps
