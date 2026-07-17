# ts-annotations-and-assertions Checklist

Grep the diff for `as `, `!`, `@ts-`, `any`, `{}` — then walk this list:

- [ ] **`as` is the last resort, never `satisfies` over annotation reflexively.** Tie-breaker between
      annotation and `satisfies`: do you use the *narrow* type (specific keys/literals) afterwards? If
      no → annotation. If yes → `satisfies`. If you also need it frozen → `as const satisfies` (closed
      event-type / ErrorCode / route tables). A `let` you reassign or an empty seed → annotation.
- [ ] **No `as` on untrusted input** — external data parsed as `unknown` and schema-validated.
- [ ] **Every `as` and `!` has a comment** stating what you know that the compiler doesn't.
- [ ] **No `as any`**; `as unknown as T` only at a genuinely unsound, commented boundary.
- [ ] **Suppressions are `@ts-expect-error` with a reason** — no bare `@ts-ignore`, no `@ts-nocheck`.
- [ ] **No suppression of an error you didn't understand** — the error was read and addressed.
- [ ] **`as const`** used to fix literals you derive types from (this one is fine and encouraged).
- [ ] **No `{}` as "an object"** — `Record<string, unknown>` or `unknown` instead.
- [ ] **Confusing errors named, not silenced** — excess-property / fresh-vs-stale / type-vs-value
      understood rather than cast past.
