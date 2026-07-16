# ts-annotations-and-assertions Checklist

Grep the diff for `as `, `!`, `@ts-`, `any`, `{}` — then walk this list:

- [ ] **Tried in order: annotate → `satisfies` → `as`.** `satisfies` used for typed literals whose
      keys/values you want to keep — including closed event-type / ErrorCode tables
      (`as const satisfies readonly MyUnion[]`).
- [ ] **No `as` on untrusted input** — external data parsed as `unknown` and schema-validated.
- [ ] **Every `as` and `!` has a comment** stating what you know that the compiler doesn't.
- [ ] **No `as any`**; `as unknown as T` only at a genuinely unsound, commented boundary.
- [ ] **Suppressions are `@ts-expect-error` with a reason** — no bare `@ts-ignore`, no `@ts-nocheck`.
- [ ] **No suppression of an error you didn't understand** — the error was read and addressed.
- [ ] **`as const`** used to fix literals you derive types from (this one is fine and encouraged).
- [ ] **No `{}` as "an object"** — `Record<string, unknown>` or `unknown` instead.
- [ ] **Confusing errors named, not silenced** — excess-property / fresh-vs-stale / type-vs-value
      understood rather than cast past.
