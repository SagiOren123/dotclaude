# Typed libraries

When callers write `Infer<typeof schema>` and build on it, the inferred type is the product. The schema value is the source; the type is derived from it.

```ts
interface Schema<T> { parse(input: unknown): ParseResult<T> }
type Infer<S> = S extends Schema<infer T> ? T : never;

// Keys whose output includes undefined become optional properties, so callers can omit them.
type Shape = Readonly<Record<string, Schema<unknown>>>;
type Prettify<T> = { [K in keyof T]: T[K] } & {};
type InferShape<S extends Shape> = Prettify<
  { [K in keyof S as undefined extends Infer<S[K]> ? never : K]: Infer<S[K]> } &
  { [K in keyof S as undefined extends Infer<S[K]> ? K : never]?: Exclude<Infer<S[K]>, undefined> }
>;
```

- A `brand()` combinator returns `Schema<Brand<T, B>>` after validating, so the brand is earned, not cast.
- `parse` throws only for bugs; `ParseResult<T>` is in [result.ts](templates.md#resultts).
- A public function takes at most two required positional parameters; the rest go in one options object.
- `discriminatedUnion(key, variants)` indexes variants by their literal tag instead of trying each parser, with a `never` fallback.
- Split the source by constructor family (`schema.ts` for `Schema`/`Infer`/`Brand`/`InferShape`, `primitives.ts`, `object.ts`, `combinators.ts`, `errors.ts`/`result.ts`). The usual failure is extracting a 25-line `errors.ts` and leaving `schema.ts` at 400+ lines. `index.ts` exports the public API only, and every type named in an exported signature is exported too.
- Before release, run `tsd` on the built `.d.ts`, then `npx publint` and `npx @arethetypeswrong/cli --pack . --profile esm-only` on the package; both pack it first and catch broken `exports` and type resolution that `tsd` never sees. `esm-only` skips the `node10` resolution TS 7 removed. attw packs with npm only: under pnpm or yarn, pack first and pass the tarball.

## Done when

- `Infer<typeof schema>` is precise: no `any`, no `unknown` where a shape was declared (pinned with `.not.toBeAny()`).
- Optional keys are inferred as `?: T`, not a required `T | undefined`.
- `parse` returns `ParseResult<T>` with a closed `ErrorCode`.
- The public types are pinned by type-level tests, rejections included.
- The source is split by constructor family, and `index.ts` exports the public API only.
