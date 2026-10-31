# Typed libraries — schema, codec, builder

App code consumes types; a typed library *produces* them. When callers write `Infer<typeof schema>` and
build on the result, the inferred type is the product, and it gets the bar a public API gets: precise,
tested, and stable.

## `Infer` — one source of truth

The schema value is the source; the type is derived from it, never written beside it.

```ts
interface Schema<T> {
  parse(input: unknown): ParseResult<T>;
}
type Infer<S> = S extends Schema<infer T> ? T : never;

const User = object({ id: string(), age: optional(number()) });
type User = Infer<typeof User>; // { id: string; age?: number }
```

No `any` and no bare `unknown` may come out of `Infer` where the schema declared a shape — pin it with
`expectTypeOf(...).not.toBeAny()` ([tests.md](tests.md#the-any-trap)).

## `InferShape` — optional keys as `?: T`, not required `T | undefined`

Keys whose schema output includes `undefined` (from `optional(...)`) must become **optional
properties** on the inferred object. Otherwise callers can't omit the key and must write
`age: undefined`.

```ts
type Shape = Readonly<Record<string, Schema<unknown>>>;

type Prettify<T> = { [K in keyof T]: T[K] } & {};

type InferShape<S extends Shape> = Prettify<
  {
    [K in keyof S as undefined extends Infer<S[K]> ? never : K]: Infer<S[K]>;
  } & {
    [K in keyof S as undefined extends Infer<S[K]> ? K : never]?: Exclude<
      Infer<S[K]>,
      undefined
    >;
  }
>;
```

Two key-remapped halves (required, optional) intersected, then `Prettify` flattens the intersection so
hovers show one object. Key remapping itself: [generics.md](generics.md#mapped-conditional-and-template-literal-types).

## Brands for nominal IDs

Brands use the `Brand<T, B>` helper in [types.md](types.md#brands-for-nominal-ids). A `brand()`
combinator returns `Schema<Brand<T, B>>` after validating, so the brand is earned, not cast.

## `Result` over throwing

Bad input is an expected outcome, not an exception: `parse` returns `ParseResult<T>` (a
`Result<T, readonly ValidationError[]>`) with structured errors, and throws only for programmer bugs.
Start from [`../templates/result.ts`](../templates/result.ts) — `Ok`/`Err`, a `ValidationError` with a
path, and a **closed** `ErrorCode` union so callers can switch over every code exhaustively. The same
`Result` serves application code: [errors-and-values.md](errors-and-values.md).

## API shape

A public function takes at most two required positional parameters; optional ones go in one options
object. Call sites stay readable (no `f(x, true, false)`), and a new option doesn't break callers.

## Discriminated unions in the DSL

For `discriminatedUnion(key, variants)`, index the variants by their literal discriminant (a `Map` or
record) instead of trying each variant's parser in turn — clearer errors and less work. Keep a
`never` fallback for unknown tags ([types.md](types.md#discriminated-unions-and-never)).

## Source layout

A green type-check with an unreadable tree still fails review. The usual failure: extract a 25-line
`errors.ts` and leave `schema.ts` at 400+ lines. The leftover is the thing that needed cutting — length
is how you notice it, family is how you cut it (defer to the project's own line limit, if it has one).
Split by **constructor family**:

- `schema.ts` — `Schema`, `Infer`, `Brand`, `InferShape` only
- `primitives.ts` — string / number / boolean / literal / array
- `object.ts` — object + unknown-key policy
- `combinators.ts` — union / discriminatedUnion / lazy / refine / transform
- `errors.ts` / `result.ts` — validation errors + `Result` helpers

`index.ts` exports the public API only; implementation details stay unexported. Every type named in an
exported signature is exported too (`export type`), so callers never dig it out with
`Parameters<typeof f>[0]`. Done when a stranger finds `ValidationError`, `Result`, and
`string()`/`object()` in ≤3 files, and the README shows `Infer<typeof schema>` once.

## Tests

The public types are the contract, so they are tested like one: `expectTypeOf` on every `Infer` result,
`@ts-expect-error` on every misuse the types must reject (wrong brand, missing required key), and
`tsd` on the built `.d.ts` before release ([tests.md](tests.md#tsd-and-expect-type)).

## Done when

- `Infer<typeof schema>` is precise: no `any`, no `unknown` where a shape was declared.
- Optional keys are inferred as `?: T`, not a required `T | undefined` (`InferShape`).
- `parse` returns `ParseResult<T>` with a closed `ErrorCode`.
- The public types are pinned by type-level tests, rejections included.
- The source is split by constructor family, and `index.ts` exports the public API only.
