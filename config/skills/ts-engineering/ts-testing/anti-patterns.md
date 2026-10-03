# ts-testing Anti-Patterns

## Asserting a type against an `any` value (passes everything)

```ts
const result: any = getThing();
expectTypeOf(result).toEqualTypeOf<User>(); // PASSES even though it tests nothing
```

`any` is assignable to and from every type, so every matcher passes. Whenever `any` could leak, add
`expectTypeOf(result).not.toBeAny()` first. A green type suite over `any` is false confidence.

## A type test that cannot fail

```ts
expectTypeOf(x).toExtend<unknown>(); // everything is assignable to unknown
```

If the asserted type is so wide nothing could violate it, the test proves nothing. Assert the *exact*
type with `toEqualTypeOf`, and confirm the test goes red when you deliberately break the type once.

## Only testing the value, when the product is the type

```ts
test('Pretty type works', () => {
  expect(prettify({ a: 1 })).toEqual({ a: 1 }); // runtime identity — says nothing about the type
});
```

For a utility/derived/generic type, the runtime value is often unchanged — the whole point is the
*type*. Add `expectTypeOf` assertions, or the refactor that breaks the type ships silently.

## Skipping the rejection cases

Testing only that valid input is accepted misses half the contract. Assert that invalid input is
*rejected* with `@ts-expect-error`:

```ts
// @ts-expect-error — must reject an unknown role
setRole('superuser');
```

Without this, a change that wrongly widens the parameter passes every test.

## `@ts-expect-error` with no reason (and letting it rot)

```ts
// @ts-expect-error
doThing(x);
```

Add the reason, same as in production code. And know that if the line *stops* erroring,
`@ts-expect-error` will fail the build — that is correct; update the test, don't switch to `@ts-ignore`.

## `toExtend` (assignable) where `toEqualTypeOf` (exact) was meant

`toExtend` only checks one-way assignability, so it passes for a type wider than you intended. Use
it only when you genuinely mean "assignable to"; default to `toEqualTypeOf` for "is exactly."
(`toMatchTypeOf` is the deprecated alias for `toExtend`.)

## Testing implementation details of a type instead of its contract

Asserting the intermediate shape of a mapped type, rather than the final type a consumer sees, makes
the test brittle to internal refactors that don't change behavior. Assert the type at the boundary the
consumer uses.
