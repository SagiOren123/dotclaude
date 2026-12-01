# Testing

## Which checker runs them

`vitest run` never fails a wrong `expectTypeOf`, and `vitest --typecheck` checks only `*.test-d.ts` by default, so a wrong `expectTypeOf` in a `.test.ts` passes `vitest run --typecheck` and fails only `tsc`. Either `tsc --noEmit` covers the test files (the default here), or type tests live in `*.test-d.ts` and CI runs `vitest --typecheck`.

## Matchers

```ts
expectTypeOf(value).toEqualTypeOf<Expected>();          // exact, both directions
expectTypeOf(fn).parameter(0).toEqualTypeOf<string>();
expectTypeOf(fn).returns.toEqualTypeOf<number>();
expectTypeOf(result).not.toBeAny();
```

`toMatchTypeOf` is deprecated in favour of `toExtend` (or `toMatchObjectType` for object shapes). `toExtend` is an assignability check, and `any` is assignable to everything: `expectTypeOf(x as any).toExtend<string>()` passes and tests nothing. `toExtend<unknown>()` passes for every `x`. Break the type once and watch the test go red. Assert the type a consumer uses, not a mapped type's intermediate shape.

## Rejections and runtime

`@ts-expect-error` is satisfied by *any* error on the next line, so a typo'd function name passes too: keep one call per directive, whose only possible error is the one its reason names. It suppresses only the type error, so at a test file's top level the bad call would also run; that is why rejections sit in a never-called function. If a refactor widens a parameter, the directive turns red: update the test, never switch to `@ts-ignore`.

Runtime tests cover the branches types don't verify: an empty array, an `Err`, a guard that throws on a bug.

```ts
expect(findUser(users, 'u_404')).toEqual({ ok: false, error: { kind: 'not_found', id: 'u_404' } });
expect(() => render({ status: 'bogus' } as never)).toThrow(); // impossible value, to reach the bug guard
```

Without Vitest, `expect-type` provides the same `expectTypeOf`.
