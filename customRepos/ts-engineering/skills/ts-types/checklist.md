# ts-types Checklist

Before marking a type complete:

- [ ] **No `any`** — deliberate ones have a comment; edges use `unknown` + narrowing.
- [ ] **Boundaries annotated** (params, public/exported returns, exported values); locals left to infer.
- [ ] **No annotation that just repeats inference.**
- [ ] **Illegal states unrepresentable** — contradictory booleans replaced by a discriminated union.
- [ ] **Narrowed, not asserted** — `typeof`/`in`/`instanceof`/discriminant, no `as` past a check.
- [ ] **Exhaustiveness guarded** — a `never` check on unions that must handle every member.
- [ ] **`interface` vs `type` chosen deliberately**, one declaration per concept.
- [ ] **Variations derived** with `Pick`/`Omit`/`Partial`/`Record`, not hand-copied — and `Omit`
      keys spell-checked (or `Pick` used instead).
- [ ] **`noUncheckedIndexedAccess` `undefined` handled** at every index/record access.
- [ ] `tsc --noEmit` is clean under the project's strict config.
