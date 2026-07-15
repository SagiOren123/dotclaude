# ts-testing Checklist

- [ ] **Type-as-product is type-tested** — generics, derived/utility types, overloads, schema-inferred
      types have `expectTypeOf` assertions, not just value assertions.
- [ ] **Exact match by default** — `toEqualTypeOf`, not `toMatchTypeOf`, unless "assignable to" is meant.
- [ ] **No assertion against `any`** — `.not.toBeAny()` guards anywhere `any` could leak.
- [ ] **Rejection cases covered** — `@ts-expect-error` asserts that invalid usage is rejected, with a reason.
- [ ] **The type test can fail** — verified by breaking the asserted type once and seeing red.
- [ ] **Runtime tests in AAA**, one behavior each, names that state the behavior.
- [ ] **Error/edge branches tested** — empty input, throws, rejected promises.
- [ ] **Both layers co-located** for a module's contract (runtime + `expectTypeOf` in one file).
- [ ] **`tsd` reserved for library `.d.ts` release gating**, not app code.
- [ ] `vitest run` green and `tsc --noEmit` clean.
