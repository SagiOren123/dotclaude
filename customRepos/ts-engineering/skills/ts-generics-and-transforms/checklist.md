# ts-generics-and-transforms Checklist

- [ ] **Every type parameter earns its place** — appears in ≥2 related positions; delete it if
      removing it says the same thing.
- [ ] **Constraints are as narrow as the real requirement** — no `extends Function`/`any`/`object`
      standing in for a specific shape.
- [ ] **Inference fills type parameters** — callers don't pass `<T>` by hand without reason.
- [ ] **Nothing restated that could be derived** — unions from `keyof`/`(typeof x)[number]`, return
      types from `ReturnType`, element types from indexed access.
- [ ] **Derived vs decoupled chosen on purpose** — coupled when they must move together; explicit type
      when one is a contract that must stay put.
- [ ] **Distributivity is intentional** — checked whether the conditional should distribute over
      unions; wrapped in `[ ]` where it shouldn't.
- [ ] **No hand-rolled reimplementation** of `Partial`/`Pick`/`Omit`/`ReturnType` etc.
- [ ] **Schema object Infer uses key remapping** — optionals as `?: T` (`InferShape`), not required `T | undefined` keys. See `references/mapped-and-conditional.md`.
- [ ] **Generic helpers preserve caller types** — return `F`/`T`, not `any`.
- [ ] Clever transforms carry a one-line comment. `tsc --noEmit` clean.
